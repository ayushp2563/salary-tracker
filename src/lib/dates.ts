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

export const addDays = (day: DayKey, days: number): DayKey => {
  const d = parseDay(day);
  d.setDate(d.getDate() + days);
  return toDayKey(d);
};

/** Monday of the week that contains `day`. Work weeks run Monday–Sunday. */
export const weekStart = (day: DayKey = todayKey()): DayKey => {
  const d = parseDay(day);
  const weekday = d.getDay();
  d.setDate(d.getDate() + (weekday === 0 ? -6 : 1 - weekday));
  return toDayKey(d);
};

export const weekEnd = (monday: DayKey) => addDays(monday, 6);

export const formatPeriod = (from: DayKey, to: DayKey) => {
  if (!from || !to) return '';
  if (from === to) return formatDay(from);
  const start = parseDay(from);
  const end = parseDay(to);
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${formatDay(from, { month: 'short', day: 'numeric' })}–${end.getDate()}`;
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  return `${formatDay(from, { month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric' })} – ${formatDay(to, { month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric' })}`;
};

/** A week belongs to the month that holds its Wednesday, so a week that crosses a month stays in one place. */
export const weekMonth = (monday: DayKey): MonthRef => {
  const mid = parseDay(addDays(monday, 2));
  return { year: mid.getFullYear(), month: mid.getMonth() };
};

export const weeksInMonth = (month: MonthRef): DayKey[] => {
  const weeks: DayKey[] = [];
  let monday = weekStart(toDayKey(new Date(month.year, month.month, 1)));
  const last = toDayKey(new Date(month.year, month.month, daysInMonth(month.year, month.month)));
  while (monday <= last) {
    if (sameMonth(weekMonth(monday), month)) weeks.push(monday);
    monday = addDays(monday, 7);
  }
  return weeks;
};
