import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NotificationMapEntry, PaymentRecord, Transaction } from '@/types';
import { storage } from '@/lib/storage';
import { addPeriods, getCurrentPeriod } from '@/lib/date';
import { getDueItems, isPaid } from '@/lib/payments';
import { getCategoryById } from '@/lib/categories';

const CHANNEL_ID = 'bills';

// Hours (24h) at which a reminder fires on the due day itself, every 3 hours starting 08:00.
const PAYMENT_DAY_HOURS = [8, 11, 14, 17, 20, 23];

// Schedule beyond the current month so reminders still fire if the app isn't opened for a while.
const MONTHS_AHEAD = 2;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationSetup(): Promise<boolean> {
  // Scheduled local notifications aren't supported in browsers.
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Ödeme Hatırlatmaları',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  return requested.granted;
}

async function scheduleAt(date: Date, title: string, body: string): Promise<string | null> {
  if (date.getTime() <= Date.now()) return null;
  return Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: CHANNEL_ID,
    },
  });
}

async function cancelIdentifiers(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
}

/**
 * Recomputes scheduled local notifications for unpaid bills and installments, for the current
 * month and the next MONTHS_AHEAD months.
 * - Cancels notifications for items already paid, deleted, or outside that window.
 * - Leaves already-scheduled entries untouched (call cancelBillNotifications first if a bill was edited).
 * - Schedules a reminder 1 day before the due date, plus repeating reminders every 3 hours from 08:00
 *   on the due day itself, stopping once the item is marked paid.
 */
export async function syncBillNotifications(
  transactions: Transaction[],
  payments: PaymentRecord[]
): Promise<void> {
  const granted = await ensureNotificationSetup();
  if (!granted) return;

  const currentPeriod = getCurrentPeriod();
  const pending = Array.from({ length: MONTHS_AHEAD + 1 }, (_, i) => addPeriods(currentPeriod, i))
    .flatMap((period) => getDueItems(transactions, period))
    .filter((item) => !isPaid(payments, item.transaction.id, item.period))
    .map((item) => ({ ...item, key: `${item.transaction.id}:${item.period}` }));
  const pendingKeys = new Set(pending.map((item) => item.key));

  let map = await storage.getNotificationMap();
  for (const entry of map.filter((e) => !pendingKeys.has(e.key))) {
    await cancelIdentifiers(entry.identifiers);
  }
  map = map.filter((e) => pendingKeys.has(e.key));

  const scheduledKeys = new Set(map.map((e) => e.key));
  for (const { key, transaction, dueDate } of pending) {
    if (scheduledKeys.has(key)) continue;

    const category = getCategoryById(transaction.categoryId);
    const part = transaction.installment
      ? ` (taksit ${transaction.installment.index}/${transaction.installment.total})`
      : '';
    const label = `${category ? `${category.icon} ` : ''}${transaction.name}${part}`;
    const at = (dayOffset: number, hour: number) =>
      new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate() + dayOffset, hour);
    const identifiers: string[] = [];

    const reminderId = await scheduleAt(at(-1, 9), 'Yaklaşan ödeme', `${label} ödemenin son günü yarın.`);
    if (reminderId) identifiers.push(reminderId);

    for (const hour of PAYMENT_DAY_HOURS) {
      const id = await scheduleAt(at(0, hour), 'Ödeme günü', `${label} için bugün ödeme yapman gerekiyor.`);
      if (id) identifiers.push(id);
    }

    if (identifiers.length > 0) {
      map.push({ key, identifiers });
    }
  }

  await storage.setNotificationMap(map);
}

/** Cancels and removes all scheduled notifications for a specific bill (any period), e.g. before an edit or delete. */
export async function cancelBillNotifications(transactionId: string): Promise<void> {
  const map = await storage.getNotificationMap();
  const toDrop = map.filter((e) => e.key.startsWith(`${transactionId}:`));
  for (const entry of toDrop) {
    await cancelIdentifiers(entry.identifiers);
  }
  const dropKeys = new Set(toDrop.map((e) => e.key));
  await storage.setNotificationMap(map.filter((e) => !dropKeys.has(e.key)));
}
