import { useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import LandingPage from '@/components/LandingPage';
import AuthForm from '@/components/AuthForm';
import { AppHeader, type View } from '@/components/app/AppHeader';
import { MonthSummary } from '@/components/app/MonthSummary';
import { LedgerList } from '@/components/app/LedgerList';
import { SubscriptionsPanel } from '@/components/app/SubscriptionsPanel';
import { HoursPanel } from '@/components/app/HoursPanel';
import { EntrySheet, type EntryDraft } from '@/components/app/EntrySheet';
import { useLedger } from '@/hooks/useLedger';
import { useWeeklyHours } from '@/hooks/useWeeklyHours';
import { buildMonth, cashOnHand, keptHistory, type LedgerRow, type RowKind } from '@/lib/ledger';
import { currentMonth, weeksInMonth, type MonthRef } from '@/lib/dates';
import { usePrefs } from '@/store/prefs';
import { cn } from '@/lib/utils';

const QUICK_ADD: { kind: RowKind; label: string }[] = [
  { kind: 'salary', label: 'Salary' },
  { kind: 'tips', label: 'Tips' },
  { kind: 'expense', label: 'Spend' },
  { kind: 'subscription', label: 'Subscription' },
];

const Dashboard = () => {
  const { income, expenses, subscriptions, actions, loading } = useLedger();
  const weekStartsOn = usePrefs((s) => s.weekStartsOn);
  const setWeekStartsOn = usePrefs((s) => s.setWeekStartsOn);
  const hours = useWeeklyHours(weekStartsOn);
  const [view, setView] = useState<View>('ledger');
  const [month, setMonth] = useState<MonthRef>(currentMonth);
  const [draft, setDraft] = useState<EntryDraft | null>(null);

  const { rows, totals } = useMemo(
    () => buildMonth(month, income, expenses, subscriptions),
    [month, income, expenses, subscriptions]
  );
  const pocket = useMemo(() => cashOnHand(income, expenses, subscriptions), [income, expenses, subscriptions]);
  const history = useMemo(
    () => keptHistory(month, 6, income, expenses, subscriptions),
    [month, income, expenses, subscriptions]
  );
  const hoursThisMonth = useMemo(
    () => {
      const starts = new Set(weeksInMonth(month, weekStartsOn));
      return hours.weeks.filter((week) => starts.has(week.weekStart)).reduce((sum, week) => sum + week.hours, 0);
    },
    [hours.weeks, month, weekStartsOn]
  );

  const openRow = (row: LedgerRow) => setDraft({ mode: 'edit', kind: row.kind, ref: row.ref });
  const add = (kind: RowKind) => setDraft({ mode: 'new', kind });

  return (
    <div className={cn('min-h-screen', view === 'ledger' ? 'pb-28 sm:pb-16' : 'pb-16')}>
      <AppHeader view={view} onViewChange={setView} month={month} onMonthChange={setMonth} />

      <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10">
        {view === 'ledger' ? (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
            <div className="order-2 space-y-5 lg:order-1">
              <div className="hidden flex-wrap gap-2 sm:flex">
                {QUICK_ADD.map((q) => (
                  <button
                    key={q.kind}
                    onClick={() => add(q.kind)}
                    className="h-9 rounded-[3px] border border-foreground/80 px-3.5 text-sm transition-colors hover:bg-foreground hover:text-background"
                  >
                    + {q.label}
                  </button>
                ))}
              </div>
              <LedgerList month={month} rows={rows} loading={loading} onOpen={openRow} onAdd={() => add('salary')} />
            </div>
            <div className="order-1 lg:order-2">
              <div className="lg:sticky lg:top-8">
                <MonthSummary
                  month={month}
                  totals={totals}
                  cashInPocket={pocket}
                  hoursThisMonth={hoursThisMonth}
                  history={history}
                  onOpenHours={() => setView('hours')}
                />
              </div>
            </div>
          </div>
        ) : view === 'hours' ? (
          <HoursPanel
            month={month}
            weeks={hours.weeks}
            weekStartsOn={weekStartsOn}
            loading={hours.loading}
            available={hours.available}
            onWeekStartsOnChange={setWeekStartsOn}
            onSave={hours.saveWeek}
            onDelete={hours.deleteWeek}
          />
        ) : (
          <SubscriptionsPanel
            subscriptions={subscriptions}
            loading={loading}
            onAdd={() => add('subscription')}
            onOpen={(subscription) => setDraft({ mode: 'edit', kind: 'subscription', ref: { type: 'subscription', subscription } })}
          />
        )}
      </main>

      {view === 'ledger' && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/70 bg-background/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden">
          <p className="eyebrow mb-2 px-1">Write down</p>
          <div className="grid grid-cols-4 gap-2">
            {QUICK_ADD.map((q) => (
              <button
                key={q.kind}
                onClick={() => add(q.kind)}
                className={cn(
                  'h-11 rounded-[3px] border text-sm font-medium',
                  q.kind === 'expense' ? 'border-foreground bg-foreground text-background' : 'border-foreground/70'
                )}
              >
                {q.kind === 'subscription' ? 'Sub' : q.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <EntrySheet draft={draft} onClose={() => setDraft(null)} actions={actions} />
    </div>
  );
};

const Index = () => {
  const { user, loading } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="figure text-sm uppercase tracking-widest text-muted-foreground">Opening ledger…</p>
      </div>
    );
  }

  if (!user) {
    return showAuth ? <AuthForm onBack={() => setShowAuth(false)} /> : <LandingPage onGetStarted={() => setShowAuth(true)} />;
  }

  return <Dashboard />;
};

export default Index;
