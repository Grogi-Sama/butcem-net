import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Transaction } from '@/types';
import { confirmDestructive } from '@/lib/dialog';
import { getCategoryById } from '@/lib/categories';
import { addPeriods, formatCurrency, formatDayMonth, getCurrentPeriod, getDueDateForPeriod } from '@/lib/date';
import { useTheme } from '@/hooks/useTheme';

interface Props {
  transaction: Transaction;
  paid: boolean;
  onPress: () => void;
  onDelete: () => void;
}

export function BillRow({ transaction, paid, onPress, onDelete }: Props) {
  const theme = useTheme();
  const category = getCategoryById(transaction.categoryId);
  // Once this month is paid, show when it comes round again.
  const nextPeriod = addPeriods(getCurrentPeriod(), paid ? 1 : 0);
  const nextDate = getDueDateForPeriod(transaction.dueDay ?? 1, nextPeriod);

  const handleLongPress = () =>
    confirmDestructive(
      'Kaydı sil',
      `"${transaction.name}" tekrarlayan ödemesini silmek istiyor musun?`,
      onDelete
    );

  return (
    <Pressable
      onPress={onPress}
      onLongPress={handleLongPress}
      style={({ pressed }) => [styles.row, { borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.iconWrap, { backgroundColor: theme.expenseSoft }]}>
        <Text style={styles.icon}>{category?.icon ?? '🔁'}</Text>
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: theme.text }]}>{transaction.name}</Text>
        <Text style={[styles.meta, { color: theme.subtext }]}>{category?.name ?? 'Diğer'}</Text>
        <View style={styles.dateRow}>
          <Ionicons name="repeat" size={15} color={theme.primary} />
          <Text style={[styles.date, { color: theme.text }]}>{formatDayMonth(nextDate)}</Text>
        </View>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: theme.expense }]}>{formatCurrency(transaction.amount)}</Text>
        <Text style={[styles.status, { color: paid ? theme.income : theme.warning }]}>
          {paid ? 'Bu ay ödendi' : 'Bekliyor'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 18 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12, marginTop: 2 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  date: { fontSize: 13, fontWeight: '700' },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { fontSize: 15, fontWeight: '700' },
  status: { fontSize: 12, fontWeight: '700' },
});
