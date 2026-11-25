import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppData } from '@/context/AppDataContext';
import { useTheme } from '@/hooks/useTheme';
import { Card } from '@/components/ui/Card';
import { PaymentRow } from '@/components/PaymentRow';
import { formatCurrency, getCurrentPeriod, periodLabel } from '@/lib/date';
import { getDueItems } from '@/lib/payments';

export default function PaymentsScreen() {
  const theme = useTheme();
  const { transactions, isPeriodPaid, setPeriodPaid } = useAppData();
  const period = getCurrentPeriod();

  const items = getDueItems(transactions, period);
  const paidItems = items.filter((i) => isPeriodPaid(i.transaction.id, period));
  const total = items.reduce((s, i) => s + i.transaction.amount, 0);
  const paidTotal = paidItems.reduce((s, i) => s + i.transaction.amount, 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.summary}>
          <Text style={[styles.label, { color: theme.subtext }]}>
            {periodLabel(period)} · {paidItems.length}/{items.length} ödendi
          </Text>
          <View style={[styles.track, { backgroundColor: theme.border }]}>
            <View
              style={[
                styles.fill,
                { width: `${total > 0 ? (paidTotal / total) * 100 : 0}%`, backgroundColor: theme.income },
              ]}
            />
          </View>
          <View style={styles.totals}>
            <View>
              <Text style={[styles.label, { color: theme.subtext }]}>Ödenen</Text>
              <Text style={[styles.value, { color: theme.income }]}>{formatCurrency(paidTotal)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.label, { color: theme.subtext }]}>Kalan</Text>
              <Text style={[styles.value, { color: theme.expense }]}>{formatCurrency(total - paidTotal)}</Text>
            </View>
          </View>
        </Card>

        {items.length === 0 ? (
          <Card>
            <Text style={{ color: theme.subtext, textAlign: 'center' }}>
              Bu ay takip edilecek ödeme yok. Gider sayfasından tekrarlayan ödeme veya taksit ekleyebilirsin.
            </Text>
          </Card>
        ) : (
          items.map((item) => (
            <PaymentRow
              key={item.transaction.id}
              item={item}
              paid={isPeriodPaid(item.transaction.id, period)}
              onChange={(paid) => setPeriodPaid(item.transaction.id, period, paid)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  summary: { gap: 10 },
  label: { fontSize: 13, fontWeight: '600' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  totals: { flexDirection: 'row', justifyContent: 'space-between' },
  value: { fontSize: 20, fontWeight: '800', marginTop: 2 },
});
