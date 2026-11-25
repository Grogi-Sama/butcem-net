import { PaymentRecord, Transaction } from '@/types';
import { daysUntil, getDueDateForPeriod, isSamePeriod } from '@/lib/date';

export interface DueItem {
  transaction: Transaction;
  period: string;
  dueDate: Date;
}

/** Expenses that have to be actively paid (recurring bills and installments). They count as spent only once marked paid. */
export function isPayable(t: Transaction): boolean {
  return t.type === 'expense' && (!!t.installment || (t.isRecurring && !!t.dueDay));
}

/** Everything due in a "YYYY-MM" period, earliest first. */
export function getDueItems(transactions: Transaction[], period: string): DueItem[] {
  return transactions
    .filter(isPayable)
    .flatMap((t) => {
      if (!t.installment) return [{ transaction: t, period, dueDate: getDueDateForPeriod(t.dueDay!, period) }];
      return isSamePeriod(t.date, period) ? [{ transaction: t, period, dueDate: new Date(t.date) }] : [];
    })
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
}

export function isPaid(payments: PaymentRecord[], transactionId: string, period: string): boolean {
  return payments.some((p) => p.transactionId === transactionId && p.period === period);
}

export function dueStatusLabel(dueDate: Date): string {
  const d = daysUntil(dueDate);
  if (d < 0) return `${Math.abs(d)} gün gecikti`;
  if (d === 0) return 'Bugün';
  if (d === 1) return 'Yarın';
  return `${d} gün kaldı`;
}
