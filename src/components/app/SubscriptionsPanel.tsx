import { Plus } from 'lucide-react';
import { Money } from './Money';
import { isActive, monthlyCost, nextCharge } from '@/lib/ledger';
import { formatDay, parseDay, todayKey } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { CYCLE_LABEL, type Subscription } from '@/types/subscription';

interface SubscriptionsPanelProps {
  subscriptions: Subscription[];
  loading: boolean;
  onOpen: (sub: Subscription) => void;
  onAdd: () => void;
}

const daysUntil = (day: string) => {
  const ms = parseDay(day).getTime() - parseDay(todayKey()).getTime();
  return Math.round(ms / 86400000);
};

const dueLabel = (day: string | null) => {
  if (!day) return '—';
  const n = daysUntil(day);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n < 7) return `In ${n} days`;
  return formatDay(day);
};

const Ticket = ({ sub, onOpen }: { sub: Subscription; onOpen: () => void }) => {
  const active = isActive(sub);
  const next = active ? nextCharge(sub) : null;
  const soon = next !== null && daysUntil(next) <= 3;

  return (
    <button
      onClick={onOpen}
      className={cn(
        'group relative flex w-full items-stretch border border-border bg-card text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        !active && 'opacity-55'
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-display text-xl leading-tight">{sub.name}</p>
          {!active ? <span className="stamp shrink-0">Cancelled</span> : soon && <span className="stamp shrink-0">Due soon</span>}
        </div>
        <p className="text-xs text-muted-foreground">
          {CYCLE_LABEL[sub.cycle]} · {sub.payment_source === 'tips' ? 'cash' : 'card'}
          {sub.cycle !== 'monthly' && (
            <>
              {' · '}
              <Money value={monthlyCost(sub)} />
              /mo
            </>
          )}
        </p>
      </div>
      <div className="relative flex w-32 shrink-0 flex-col items-end justify-between border-l border-dashed border-border p-4">
        <span className="absolute -left-[7px] -top-[7px] h-3.5 w-3.5 rounded-full border border-border bg-background" />
        <span className="absolute -bottom-[7px] -left-[7px] h-3.5 w-3.5 rounded-full border border-border bg-background" />
        <Money value={sub.amount} className="text-lg font-medium" />
        <div className="text-right">
          <p className="eyebrow">Next</p>
          <p className={cn('figure text-sm', soon && 'text-stamp')}>{dueLabel(next)}</p>
        </div>
      </div>
    </button>
  );
};

export const SubscriptionsPanel = ({ subscriptions, loading, onOpen, onAdd }: SubscriptionsPanelProps) => {
  const active = subscriptions.filter((s) => isActive(s));
  const ended = subscriptions.filter((s) => !isActive(s));
  const perMonth = active.reduce((acc, s) => acc + monthlyCost(s), 0);
  const byDue = [...active].sort((a, b) => (nextCharge(a) || '9999') < (nextCharge(b) || '9999') ? -1 : 1);

  return (
    <section className="animate-slip space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-foreground/60 pb-6">
        <div>
          <p className="eyebrow">Subscriptions</p>
          <p className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
            <Money value={perMonth} className="font-display" /> a month
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            That's <Money value={perMonth * 12} /> a year across {active.length} active{' '}
            {active.length === 1 ? 'subscription' : 'subscriptions'}.
          </p>
        </div>
        <button
          onClick={onAdd}
          className="inline-flex h-10 items-center gap-2 rounded-[3px] border border-foreground px-4 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"
        >
          <Plus className="h-4 w-4" /> Add subscription
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : subscriptions.length === 0 ? (
        <div className="border border-dashed border-foreground/40 px-6 py-12 text-center">
          <p className="font-display text-xl">No subscriptions yet.</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Add Netflix, your phone plan or the gym. Each charge shows up in the ledger on its own date.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {byDue.map((sub) => (
              <Ticket key={sub.id} sub={sub} onOpen={() => onOpen(sub)} />
            ))}
          </div>
          {ended.length > 0 && (
            <div className="space-y-3">
              <p className="eyebrow">Cancelled</p>
              <div className="grid gap-4 md:grid-cols-2">
                {ended.map((sub) => (
                  <Ticket key={sub.id} sub={sub} onOpen={() => onOpen(sub)} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
