import type { ReactNode } from 'react';
import { Money } from './Money';
import type { MonthTotals } from '@/lib/ledger';
import { monthName, sameMonth, type MonthRef } from '@/lib/dates';
import { cn } from '@/lib/utils';

interface MonthSummaryProps {
  month: MonthRef;
  totals: MonthTotals;
  cashInPocket: number;
  hoursThisMonth: number;
  history: { month: MonthRef; kept: number }[];
  onOpenHours: () => void;
}

const Line = ({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) => (
  <div className={cn('flex items-baseline gap-2 text-sm', strong && 'text-base font-medium')}>
    <span className={cn(!strong && 'text-muted-foreground')}>{label}</span>
    <span className="mb-1 flex-1 border-b border-dotted border-border" />
    {children}
  </div>
);

const SPLIT = [
  { key: 'cash', label: 'Cash', className: 'bg-[hsl(var(--ink-out))]' },
  { key: 'card', label: 'Card', className: 'bg-[hsl(var(--ink-out)/0.55)]' },
  { key: 'subscriptions', label: 'Subs', className: 'bg-[hsl(var(--stamp)/0.75)]' },
] as const;

export const MonthSummary = ({ month, totals, cashInPocket, hoursThisMonth, history, onOpenHours }: MonthSummaryProps) => {
  const base = Math.max(totals.income, totals.spent, 1);
  const peak = Math.max(...history.map((h) => Math.abs(h.kept)), 1);

  return (
    <aside className="space-y-8">
      <section className="receipt animate-slip px-6 pb-7 pt-6">
        <div className="flex items-start justify-between gap-3">
          <p className="eyebrow">Statement</p>
          <p className="eyebrow">
            {monthName(month, 'short')} {month.year}
          </p>
        </div>

        <div className="mt-6">
          <p className="font-display text-2xl leading-none">
            {totals.kept >= 0 ? 'You kept' : 'You went over by'}
          </p>
          <Money
            value={Math.abs(totals.kept)}
            className={cn('mt-2 block text-[2.75rem] font-medium leading-none', totals.kept < 0 && 'ink-out')}
          />
        </div>

        <div className="mt-6 flex h-2.5 w-full overflow-hidden rounded-[2px] bg-[hsl(var(--ink-in)/0.18)]" aria-hidden>
          {SPLIT.map((s) => {
            const value = totals[s.key];
            if (!value) return null;
            return <div key={s.key} className={s.className} style={{ width: `${(value / base) * 100}%` }} />;
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          {SPLIT.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5">
              <span className={cn('h-2 w-2 rounded-[1px]', s.className)} />
              {s.label}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[1px] bg-[hsl(var(--ink-in)/0.35)]" />
            Kept
          </span>
        </div>

        <div className="perforation my-6" />

        <div className="space-y-2.5">
          <Line label="Salary">
            <Money value={totals.salary} />
          </Line>
          <Line label="Tips">
            <Money value={totals.tips} />
          </Line>
          <Line label="Cash spent">
            <Money value={-totals.cash} />
          </Line>
          <Line label="Card spent">
            <Money value={-totals.card} />
          </Line>
          <Line label="Subscriptions">
            <Money value={-totals.subscriptions} />
          </Line>
        </div>
        <div className="my-4 border-t border-foreground/70" />
        <Line label="Balance" strong>
          <Money value={totals.kept} ink />
        </Line>
      </section>

      <section className="flex items-center justify-between gap-4 border border-dashed border-foreground/40 px-5 py-4">
        <div>
          <p className="eyebrow">Cash in your pocket</p>
          <p className="mt-1 text-xs text-muted-foreground">All tips so far, minus everything paid in cash.</p>
        </div>
        <Money value={cashInPocket} className={cn('text-xl font-medium', cashInPocket < 0 && 'ink-out')} />
      </section>

      <button
        type="button"
        onClick={onOpenHours}
        className="flex w-full items-center justify-between gap-4 border border-border px-5 py-4 text-left transition-colors hover:bg-foreground/[0.03]"
      >
        <div>
          <p className="eyebrow">Hours this month</p>
          <p className="mt-1 text-xs text-muted-foreground">Weekly log. Tap to add a week.</p>
        </div>
        <span className="figure shrink-0 whitespace-nowrap text-xl font-medium">
          {hoursThisMonth % 1 === 0 ? hoursThisMonth : hoursThisMonth.toFixed(2)} h
        </span>
      </button>

      <section>
        <p className="eyebrow mb-3">Kept, last six months</p>
        <div className="grid grid-cols-6 items-end gap-2" style={{ height: 88 }}>
          {history.map((h) => {
            const height = Math.max(3, (Math.abs(h.kept) / peak) * 64);
            const current = sameMonth(h.month, month);
            return (
              <div key={`${h.month.year}-${h.month.month}`} className="flex flex-col items-center gap-1.5">
                <div
                  title={`${monthName(h.month)}: ${h.kept.toFixed(2)}`}
                  className={cn(
                    'w-full rounded-t-[1px]',
                    h.kept >= 0 ? 'bg-[hsl(var(--ink-in))]' : 'bg-[hsl(var(--ink-out))]',
                    !current && 'opacity-35'
                  )}
                  style={{ height }}
                />
                <span className={cn('figure text-[10px] uppercase', current ? 'text-foreground' : 'text-muted-foreground')}>
                  {monthName(h.month, 'short').slice(0, 3)}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
};
