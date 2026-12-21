export type DayKey = string;

export const parseDay = (value: DayKey) => {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const toDayKey = (date: Date): DayKey => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const todayKey = () => toDayKey(new Date());

export interface MonthRef {
  year: number;
  month: number;
}

export const currentMonth = (): MonthRef => {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
};

export const shiftMonth = ({ year, month }: MonthRef, delta: number): MonthRef => {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
};

export const sameMonth = (a: MonthRef, b: MonthRef) => a.year === b.year && a.month === b.month;

export const isInMonth = (day: DayKey, { year, month }: MonthRef) => {
  const d = parseDay(day);
  return d.getFullYear() === year && d.getMonth() === month;
};

export const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

export const monthName = ({ year, month }: MonthRef, style: 'long' | 'short' = 'long') =>
  new Date(year, month, 1).toLocaleDateString('en-CA', { month: style });

export const formatDay = (day: DayKey, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) =>
  parseDay(day).toLocaleDateString('en-CA', opts);
