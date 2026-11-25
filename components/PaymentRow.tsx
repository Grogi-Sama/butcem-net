import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DueItem, dueStatusLabel } from '@/lib/payments';
import { getCategoryById } from '@/lib/categories';
import { daysUntil, formatCurrency, formatDayMonth } from '@/lib/date';
import { useTheme } from '@/hooks/useTheme';
import { Card } from '@/components/ui/Card';

interface Props {
  item: DueItem;
  paid: boolean;
  onChange: (paid: boolean) => void;
}

export function PaymentRow({ item, paid, onChange }: Props) {
  const theme = useTheme();
  const { transaction, dueDate } = item;
  const category = getCategoryById(transaction.categoryId);
  const status = paid ? 'Ödendi' : dueStatusLabel(dueDate);
  const overdue = !paid && daysUntil(dueDate) < 0;
  const statusColor = paid ? theme.income : overdue ? theme.expense : theme.warning;
  const installment = transaction.installment;

  const buttons = [
    { value: true, label: 'Ödendi', icon: 'checkmark-circle', color: theme.income },
    { value: false, label: 'Ödenmedi', icon: 'close-circle', color: theme.expense },
  ] as const;

  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.icon}>{category?.icon ?? '🔁'}</Text>
        <View style={styles.info}>
          <Text style={[styles.name, { color: theme.text }]}>{transaction.name}</Text>
          <Text style={[styles.meta, { color: theme.subtext }]}>
            {category?.name ?? 'Diğer'}
            {installment ? ` · Taksit ${installment.index}/${installment.total}` : ''}
          </Text>
        </View>
        <Text style={[styles.amount, { color: theme.text }]}>{formatCurrency(transaction.amount)}</Text>
      </View>

      <View style={styles.dateRow}>
        <Ionicons name={installment ? 'card-outline' : 'repeat'} size={16} color={theme.primary} />
        <Text style={[styles.date, { color: theme.text }]}>{formatDayMonth(dueDate)}</Text>
        <Text style={[styles.status, { color: statusColor }]}>{status}</Text>
      </View>

      <View style={styles.buttons}>
        {buttons.map((b) => {
          const selected = paid === b.value;
          return (
            <Pressable
              key={b.label}
              onPress={() => onChange(b.value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.button,
                {
                  borderColor: selected ? b.color : theme.border,
                  backgroundColor: selected ? b.color : theme.card,
                },
              ]}
            >
              <Ionicons name={b.icon} size={16} color={selected ? '#fff' : theme.subtext} />
              <Text style={[styles.buttonText, { color: selected ? '#fff' : theme.subtext }]}>{b.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, padding: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { fontSize: 22 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '800' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  date: { fontSize: 14, fontWeight: '700' },
  status: { fontSize: 13, fontWeight: '700', marginLeft: 'auto' },
  buttons: { flexDirection: 'row', gap: 10 },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  buttonText: { fontSize: 13, fontWeight: '700' },
});
