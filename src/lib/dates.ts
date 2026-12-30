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

/** 0 = Sunday through 6 = Saturday, matching `Date.getDay()`. */
export type WeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export const isWeekStartsOn = (value: unknown): value is WeekStartsOn =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6;

/** First day of the week that contains `day`. */
export const weekStart = (day: DayKey = todayKey(), startsOn: WeekStartsOn = 1): DayKey => {
  const d = parseDay(day);
  const delta = (d.getDay() - startsOn + 7) % 7;
  d.setDate(d.getDate() - delta);
  return toDayKey(d);
};

export const weekEnd = (start: DayKey) => addDays(start, 6);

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

/** A week belongs to the month that holds its fourth day, so a week that crosses a month stays in one place. */
export const weekMonth = (start: DayKey): MonthRef => {
  const mid = parseDay(addDays(start, 3));
  return { year: mid.getFullYear(), month: mid.getMonth() };
};

export const weeksInMonth = (month: MonthRef, startsOn: WeekStartsOn = 1): DayKey[] => {
  const weeks: DayKey[] = [];
  let start = weekStart(toDayKey(new Date(month.year, month.month, 1)), startsOn);
  const last = toDayKey(new Date(month.year, month.month, daysInMonth(month.year, month.month)));
  while (start <= last) {
    if (sameMonth(weekMonth(start), month)) weeks.push(start);
    start = addDays(start, 7);
  }
  return weeks;
};
