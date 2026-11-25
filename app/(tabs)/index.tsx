import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppData } from '@/context/AppDataContext';
import { useTheme } from '@/hooks/useTheme';
import { Card } from '@/components/ui/Card';
import { formatCurrency, formatDayMonth, getCurrentPeriod, periodLabel, periodLabelShort } from '@/lib/date';
import { dueStatusLabel, getDueItems } from '@/lib/payments';
import {
  getAllTimeTotals,
  getExpenseForPeriod,
  getFutureProjection,
  getIncomeForPeriod,
  sumEntries,
} from '@/lib/summary';

export default function DashboardScreen() {
  const theme = useTheme();
  const { transactions, payments, isPeriodPaid } = useAppData();
  const period = getCurrentPeriod();

  const totalIncome = sumEntries(getIncomeForPeriod(transactions, period));
  const totalExpense = sumEntries(getExpenseForPeriod(transactions, payments, period));
  const balance = totalIncome - totalExpense;

  const dueItems = getDueItems(transactions, period);
  const unpaid = dueItems.filter((i) => !isPeriodPaid(i.transaction.id, period));
  const unpaidTotal = unpaid.reduce((s, i) => s + i.transaction.amount, 0);
  const next = unpaid[0];

  const allTime = getAllTimeTotals(transactions, payments);
  const forecast = getFutureProjection(transactions, 6);
  const [forecastPage, setForecastPage] = useState(0);
  const forecastPageCount = Math.max(1, Math.ceil(forecast.length / 2));
  const visibleForecast = forecast.slice(forecastPage * 2, forecastPage * 2 + 2);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={[styles.balanceCard, { backgroundColor: theme.primary }]}>
          <Text style={styles.balanceLabel}>{periodLabel(period)} Bakiyesi</Text>
          <Text style={styles.balanceValue}>{formatCurrency(balance)}</Text>
          <View style={styles.balanceRow}>
            <View style={styles.balanceItem}>
              <Ionicons name="arrow-down-circle" size={16} color="#dcfce7" />
              <Text style={styles.balanceItemText}>{formatCurrency(totalIncome)}</Text>
            </View>
            <View style={styles.balanceItem}>
              <Ionicons name="arrow-up-circle" size={16} color="#fee2e2" />
              <Text style={styles.balanceItemText}>{formatCurrency(totalExpense)}</Text>
            </View>
          </View>
        </Card>

        <View style={styles.quickActions}>
          <Pressable
            onPress={() => router.push({ pathname: '/transaction-form', params: { type: 'income' } })}
            style={[styles.quickBtn, { backgroundColor: theme.incomeSoft }]}
          >
            <Ionicons name="add-circle" size={20} color={theme.income} />
            <Text style={[styles.quickBtnText, { color: theme.income }]}>Gelir Ekle</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: '/transaction-form', params: { type: 'expense' } })}
            style={[styles.quickBtn, { backgroundColor: theme.expenseSoft }]}
          >
            <Ionicons name="add-circle" size={20} color={theme.expense} />
            <Text style={[styles.quickBtnText, { color: theme.expense }]}>Gider Ekle</Text>
          </Pressable>
        </View>

        {dueItems.length > 0 && (
          <Pressable onPress={() => router.push('/payments')}>
            <Card style={styles.dueCard}>
              <View style={styles.dueTop}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Bu Ayın Ödemeleri</Text>
                <Text style={[styles.dueCount, { color: theme.subtext }]}>
                  {dueItems.length - unpaid.length}/{dueItems.length} ödendi
                </Text>
                <Ionicons name="chevron-forward" size={16} color={theme.subtext} />
              </View>
              {next ? (
                <>
                  <Text style={[styles.dueAmount, { color: theme.expense }]}>
                    {formatCurrency(unpaidTotal)} kaldı
                  </Text>
                  <Text style={[styles.dueNext, { color: theme.text }]}>
                    {next.transaction.name} · {formatDayMonth(next.dueDate)} ({dueStatusLabel(next.dueDate)})
                  </Text>
                </>
              ) : (
                <Text style={[styles.dueAmount, { color: theme.income }]}>Hepsi ödendi 🎉</Text>
              )}
            </Card>
          </Pressable>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Gelecek Aylar (Beklenen)</Text>
          <View style={styles.forecastCarousel}>
            <Pressable
              onPress={() => setForecastPage((p) => Math.max(0, p - 1))}
              disabled={forecastPage === 0}
              style={[
                styles.forecastArrow,
                { backgroundColor: theme.primarySoft, opacity: forecastPage === 0 ? 0.35 : 1 },
              ]}
            >
              <Ionicons name="chevron-back" size={18} color={theme.primary} />
            </Pressable>

            <View style={styles.forecastRow}>
              {visibleForecast.map((f) => {
                const net = f.expectedIncome - f.expectedExpense;
                return (
                  <Card key={f.period} style={styles.forecastCard}>
                    <Text style={[styles.forecastMonth, { color: theme.subtext }]}>
                      {periodLabelShort(f.period)}
                    </Text>
                    <View style={styles.forecastLine}>
                      <Ionicons name="arrow-down-circle" size={13} color={theme.income} />
                      <Text style={[styles.forecastValue, { color: theme.income }]} numberOfLines={1}>
                        {formatCurrency(f.expectedIncome)}
                      </Text>
                    </View>
                    <View style={styles.forecastLine}>
                      <Ionicons name="arrow-up-circle" size={13} color={theme.expense} />
                      <Text style={[styles.forecastValue, { color: theme.expense }]} numberOfLines={1}>
                        {formatCurrency(f.expectedExpense)}
                      </Text>
                    </View>
                    <View style={[styles.forecastDivider, { backgroundColor: theme.border }]} />
                    <Text
                      style={[styles.forecastNet, { color: net >= 0 ? theme.income : theme.expense }]}
                      numberOfLines={1}
                    >
                      {formatCurrency(net)}
                    </Text>
                  </Card>
                );
              })}
            </View>

            <Pressable
              onPress={() => setForecastPage((p) => Math.min(forecastPageCount - 1, p + 1))}
              disabled={forecastPage >= forecastPageCount - 1}
              style={[
                styles.forecastArrow,
                {
                  backgroundColor: theme.primarySoft,
                  opacity: forecastPage >= forecastPageCount - 1 ? 0.35 : 1,
                },
              ]}
            >
              <Ionicons name="chevron-forward" size={18} color={theme.primary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Tüm Zamanlar</Text>
          <Card style={styles.allTimeCard}>
            {[
              { label: 'Gelir', value: allTime.income, color: theme.income },
              { label: 'Gider', value: allTime.expense, color: theme.expense },
              { label: 'Net', value: allTime.balance, color: allTime.balance >= 0 ? theme.income : theme.expense },
            ].map((row) => (
              <View key={row.label} style={styles.allTimeRow}>
                <Text style={[styles.allTimeLabel, { color: theme.subtext }]}>{row.label}</Text>
                <Text style={[styles.allTimeValue, { color: row.color }]}>{formatCurrency(row.value)}</Text>
              </View>
            ))}
          </Card>
        </View>

        {Platform.OS === 'web' && (
          <Text style={[styles.webNote, { color: theme.subtext }]}>
            Tarayıcı sürümünde bildirim gönderilemez; veriler bu cihazda saklanır.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  webNote: { fontSize: 11, textAlign: 'center' },
  balanceCard: { gap: 8 },
  balanceLabel: { color: '#e0e7ff', fontSize: 13, fontWeight: '600' },
  balanceValue: { color: '#fff', fontSize: 32, fontWeight: '800' },
  balanceRow: { flexDirection: 'row', gap: 20, marginTop: 4 },
  balanceItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  balanceItemText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  quickActions: { flexDirection: 'row', gap: 12 },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  quickBtnText: { fontWeight: '700', fontSize: 14 },
  section: { gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  dueCard: { gap: 6 },
  dueTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dueCount: { fontSize: 12, fontWeight: '600', marginLeft: 'auto' },
  dueAmount: { fontSize: 20, fontWeight: '800' },
  dueNext: { fontSize: 13, fontWeight: '600' },
  forecastCarousel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  forecastArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forecastRow: { flex: 1, flexDirection: 'row', gap: 10 },
  forecastCard: { flex: 1, gap: 6, minWidth: 0, paddingHorizontal: 10 },
  forecastMonth: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  forecastLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  forecastValue: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  forecastDivider: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
  forecastNet: { fontSize: 14, fontWeight: '800' },
  allTimeCard: { gap: 8 },
  allTimeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  allTimeLabel: { fontSize: 13, fontWeight: '600' },
  allTimeValue: { fontSize: 16, fontWeight: '800' },
});
