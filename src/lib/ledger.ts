import type { SalaryEntry } from '@/hooks/useSalaryEntries';
import type { Expense } from '@/types/expense';
import type { Subscription } from '@/types/subscription';
import {
  daysInMonth,
  formatPeriod,
  isInMonth,
  MonthRef,
  parseDay,
  shiftMonth,
  toDayKey,
  todayKey,
  type DayKey,
} from './dates';

export type RowKind = 'salary' | 'tips' | 'expense' | 'subscription';

export type LedgerRef =
  | { type: 'income'; entry: SalaryEntry }
  | { type: 'expense'; expense: Expense }
  | { type: 'subscription'; subscription: Subscription };

export interface LedgerRow {
  key: string;
  date: DayKey;
  kind: RowKind;
  title: string;
  detail: string | null;
  amount: number;
  balance: number;
  ref: LedgerRef;
}

export interface MonthTotals {
  salary: number;
  tips: number;
  cash: number;
  card: number;
  subscriptions: number;
  income: number;
  spent: number;
  kept: number;
}

const incomeDate = (entry: SalaryEntry) => entry.end_date || entry.start_date;

export const chargesInMonth = (sub: Subscription, month: MonthRef): DayKey[] => {
  const first = parseDay(sub.first_charge);
  const monthStart = new Date(month.year, month.month, 1);
  const monthEnd = new Date(month.year, month.month, daysInMonth(month.year, month.month));
  const end = sub.ended_on ? parseDay(sub.ended_on) : null;
  const live = (d: Date) => d >= first && d <= monthEnd && d >= monthStart && (!end || d < end);

  const dates: Date[] = [];
  if (sub.cycle === 'weekly') {
    const d = new Date(first);
    if (d < monthStart) {
      const weeks = Math.floor((monthStart.getTime() - d.getTime()) / (7 * 86400000));
      d.setDate(d.getDate() + weeks * 7);
    }
    while (d <= monthEnd) {
      if (live(d)) dates.push(new Date(d));
      d.setDate(d.getDate() + 7);
    }
  } else if (sub.cycle === 'monthly') {
    const day = Math.min(first.getDate(), daysInMonth(month.year, month.month));
    const d = new Date(month.year, month.month, day);
    if (live(d)) dates.push(d);
  } else if (first.getMonth() === month.month) {
    const day = Math.min(first.getDate(), daysInMonth(month.year, month.month));
    const d = new Date(month.year, month.month, day);
    if (live(d)) dates.push(d);
  }
  return dates.map(toDayKey);
};

export const nextCharge = (sub: Subscription, from: DayKey = todayKey()): DayKey | null => {
  const start = parseDay(from);
  let month: MonthRef = { year: start.getFullYear(), month: start.getMonth() };
  for (let i = 0; i < 14; i += 1) {
    const hit = chargesInMonth(sub, month).find((d) => d >= from);
    if (hit) return hit;
    month = shiftMonth(month, 1);
  }
  return null;
};

export const monthlyCost = (sub: Subscription) => {
  if (sub.cycle === 'weekly') return (sub.amount * 52) / 12;
  if (sub.cycle === 'yearly') return sub.amount / 12;
  return sub.amount;
};

export const isActive = (sub: Subscription, on: DayKey = todayKey()) => !sub.ended_on || sub.ended_on > on;

export const buildMonth = (
  month: MonthRef,
  income: SalaryEntry[],
  expenses: Expense[],
  subscriptions: Subscription[]
) => {
  const rows: Omit<LedgerRow, 'balance'>[] = [];

  income.forEach((entry) => {
    const date = incomeDate(entry);
    if (!isInMonth(date, month)) return;
    const base = Number(entry.base_salary) || 0;
    const tips = Number(entry.tips) || 0;
    const hours = (Number(entry.hours_worked) || 0) + (Number(entry.extra_hours) || 0);
    const period =
      entry.start_date && entry.end_date && entry.start_date !== entry.end_date
        ? formatPeriod(entry.start_date, entry.end_date)
        : null;
    if (base > 0 || tips === 0) {
      rows.push({
        key: `${entry.id}:salary`,
        date,
        kind: 'salary',
        title: entry.description?.trim() || 'Paycheque',
        detail: [period, hours > 0 ? `${hours} h` : null].filter(Boolean).join(' · ') || null,
        amount: base,
        ref: { type: 'income', entry },
      });
    }
    if (tips > 0) {
      rows.push({
        key: `${entry.id}:tips`,
        date,
        kind: 'tips',
        title: base > 0 ? 'Tips' : entry.description?.trim() || 'Tips',
        detail: period,
        amount: tips,
        ref: { type: 'income', entry },
      });
    }
  });

  expenses.forEach((expense) => {
    if (!isInMonth(expense.expense_date, month)) return;
    rows.push({
      key: expense.id,
      date: expense.expense_date,
      kind: 'expense',
      title: expense.name,
      detail: expense.payment_source === 'tips' ? 'cash' : 'card',
      amount: -Number(expense.amount),
      ref: { type: 'expense', expense },
    });
  });

  subscriptions.forEach((subscription) => {
    chargesInMonth(subscription, month).forEach((date) => {
      rows.push({
        key: `${subscription.id}:${date}`,
        date,
        kind: 'subscription',
        title: subscription.name,
        detail: subscription.payment_source === 'tips' ? 'cash' : 'card',
        amount: -subscription.amount,
        ref: { type: 'subscription', subscription },
      });
    });
  });

  const order: Record<RowKind, number> = { salary: 0, tips: 1, subscription: 2, expense: 3 };
  rows.sort((a, b) => (a.date === b.date ? order[a.kind] - order[b.kind] : a.date < b.date ? -1 : 1));

  let running = 0;
  const withBalance: LedgerRow[] = rows.map((row) => {
    running += row.amount;
    return { ...row, balance: running };
  });

  const sum = (kinds: RowKind[], pick?: (r: LedgerRow) => boolean) =>
    withBalance
      .filter((r) => kinds.includes(r.kind) && (!pick || pick(r)))
      .reduce((acc, r) => acc + Math.abs(r.amount), 0);

  const salary = sum(['salary']);
  const tips = sum(['tips']);
  const cash = sum(['expense'], (r) => r.detail === 'cash');
  const card = sum(['expense'], (r) => r.detail === 'card');
  const subs = sum(['subscription']);
  const totals: MonthTotals = {
    salary,
    tips,
    cash,
    card,
    subscriptions: subs,
    income: salary + tips,
    spent: cash + card + subs,
    kept: salary + tips - cash - card - subs,
  };

  return { rows: withBalance.reverse(), totals };
};

// Tips arrive as cash and cash spending comes out of them, so the difference is what should be in hand.
export const cashOnHand = (income: SalaryEntry[], expenses: Expense[], subscriptions: Subscription[]) => {
  const today = todayKey();
  const tipsIn = income
    .filter((e) => incomeDate(e) <= today)
    .reduce((acc, e) => acc + (Number(e.tips) || 0), 0);
  const cashOut = expenses
    .filter((e) => e.payment_source === 'tips' && e.expense_date <= today)
    .reduce((acc, e) => acc + Number(e.amount), 0);
  let subsCash = 0;
  subscriptions
    .filter((s) => s.payment_source === 'tips')
    .forEach((s) => {
      let month: MonthRef = { year: parseDay(s.first_charge).getFullYear(), month: parseDay(s.first_charge).getMonth() };
      const now = parseDay(today);
      while (month.year < now.getFullYear() || (month.year === now.getFullYear() && month.month <= now.getMonth())) {
        subsCash += chargesInMonth(s, month).filter((d) => d <= today).length * s.amount;
        month = shiftMonth(month, 1);
      }
    });
  return tipsIn - cashOut - subsCash;
};

export const keptHistory = (
  month: MonthRef,
  count: number,
  income: SalaryEntry[],
  expenses: Expense[],
  subscriptions: Subscription[]
) =>
  Array.from({ length: count }, (_, i) => {
    const m = shiftMonth(month, i - count + 1);
    return { month: m, kept: buildMonth(m, income, expenses, subscriptions).totals.kept };
  });
