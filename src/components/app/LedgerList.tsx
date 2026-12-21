import { useState } from 'react';
import { Money } from './Money';
import type { LedgerRow } from '@/lib/ledger';
import { formatDay, monthName, parseDay, type MonthRef } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { categoryLabel } from '@/types/expense';

type Filter = 'all' | 'in' | 'out';

interface LedgerListProps {
  month: MonthRef;
  rows: LedgerRow[];
  loading: boolean;
  onOpen: (row: LedgerRow) => void;
  onAdd: () => void;
}

const KIND_NOTE: Record<LedgerRow['kind'], string> = {
  salary: 'Salary',
  tips: 'Tips',
  expense: 'Spend',
  subscription: 'Auto',
};

const rowDetail = (row: LedgerRow) => {
  const parts: string[] = [];
  if (row.kind === 'expense' && row.ref.type === 'expense') {
    parts.push(categoryLabel(row.ref.expense.category));
  }
  if (row.detail) parts.push(row.detail);
  return parts.join(' · ');
};

export const LedgerList = ({ month, rows, loading, onOpen, onAdd }: LedgerListProps) => {
  const [filter, setFilter] = useState<Filter>('all');
  const visible = rows.filter((r) => (filter === 'all' ? true : filter === 'in' ? r.amount > 0 : r.amount < 0));

  return (
    <section className="animate-slip">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="font-display text-3xl leading-none">
          {monthName(month)} <span className="text-muted-foreground">{month.year}</span>
        </h2>
        <div className="flex gap-3 text-sm" role="tablist" aria-label="Filter entries">
          {(['all', 'in', 'out'] as Filter[]).map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                'border-b-2 pb-0.5 capitalize transition-colors',
                filter === f ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {f === 'all' ? 'All' : f === 'in' ? 'Money in' : 'Money out'}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-border bg-card shadow-[0_1px_0_hsl(var(--border))]">
        <div className="hidden h-10 items-center border-b border-foreground/60 pl-14 pr-5 sm:flex">
          <span className="eyebrow flex-1">Entry</span>
          <span className="eyebrow w-28 text-right">Amount</span>
          <span className="eyebrow w-28 text-right">Balance</span>
        </div>

        <div className="ruled min-h-[21rem]">
        {loading ? (
          <p className="flex h-56 items-center justify-center pl-12 text-sm text-muted-foreground">Opening the ledger…</p>
        ) : visible.length === 0 ? (
          <div className="flex h-72 flex-col items-center justify-center gap-3 pl-12 pr-4 text-center">
            <p className="font-display text-xl">Nothing written down yet.</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              {filter === 'all'
                ? `Add a paycheque, some tips or a purchase for ${monthName(month)}.`
                : 'Nothing matches this filter this month.'}
            </p>
            {filter === 'all' && (
              <button onClick={onAdd} className="text-sm font-medium underline decoration-stamp decoration-2 underline-offset-4">
                Write the first entry
              </button>
            )}
          </div>
        ) : (
          <ol>
            {visible.map((row, index) => {
              const showDay = index === 0 || visible[index - 1].date !== row.date;
              const detail = rowDetail(row);
              return (
                <li key={row.key}>
                  <button
                    onClick={() => onOpen(row)}
                    className="group flex h-14 w-full items-center text-left transition-colors hover:bg-foreground/[0.035] focus-visible:bg-foreground/[0.05] focus-visible:outline-none"
                  >
                    <span className="figure w-11 shrink-0 text-center text-sm text-muted-foreground">
                      {showDay ? parseDay(row.date).getDate() : ''}
                    </span>
                    <span className="flex min-w-0 flex-1 items-center gap-2 pl-3 pr-3">
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
                          {row.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {KIND_NOTE[row.kind]}
                          {detail && ` · ${detail}`}
                          <span className="sm:hidden"> · {formatDay(row.date, { weekday: 'short' })}</span>
                        </span>
                      </span>
                      {row.kind === 'subscription' && <span className="stamp ml-1 shrink-0">Auto</span>}
                    </span>
                    <Money value={row.amount} signed ink className="w-28 shrink-0 pr-5 text-right text-[15px] sm:pr-0" />
                    <Money
                      value={row.balance}
                      className="hidden w-28 shrink-0 pr-5 text-right text-sm text-muted-foreground sm:block"
                    />
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        </div>
      </div>
      {!loading && rows.length > 0 && (
        <p className="mt-2 text-right text-xs text-muted-foreground">Tap any line to edit it.</p>
      )}
    </section>
  );
};
