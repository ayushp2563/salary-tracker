import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { todayKey } from '@/lib/dates';
import { usePrefs } from '@/store/prefs';
import { EXPENSE_CATEGORIES, type ExpenseCategory, type PaymentSource } from '@/types/expense';
import type { BillingCycle } from '@/types/subscription';
import type { LedgerRef, RowKind } from '@/lib/ledger';
import type { LedgerActions } from '@/hooks/useLedger';

export type EntryDraft = { mode: 'new'; kind: RowKind } | { mode: 'edit'; kind: RowKind; ref: LedgerRef };

const KINDS: { kind: RowKind; label: string; hint: string }[] = [
  { kind: 'salary', label: 'Salary', hint: 'A paycheque for a work period, from one date to another.' },
  { kind: 'tips', label: 'Tips', hint: 'Cash tips for a shift or a stretch of days.' },
  { kind: 'expense', label: 'Spend', hint: 'Something you paid for, in cash or by card.' },
  { kind: 'subscription', label: 'Subscription', hint: 'A charge that repeats on its own.' },
];

interface FormState {
  amount: string;
  date: string;
  from: string;
  to: string;
  name: string;
  hours: string;
  category: ExpenseCategory;
  source: PaymentSource;
  cycle: BillingCycle;
  ended: boolean;
}

const blank = (kind: RowKind): FormState => {
  const today = todayKey();
  return {
    amount: '',
    date: today,
    from: today,
    to: today,
    name: '',
    hours: '',
    category: 'other',
    source: kind === 'subscription' ? 'bank' : 'tips',
    cycle: 'monthly',
    ended: false,
  };
};

const fromRef = (kind: RowKind, ref: LedgerRef): FormState => {
  const base = blank(kind);
  if (ref.type === 'income') {
    const e = ref.entry;
    const to = e.end_date || e.start_date;
    const from = e.start_date || to;
    return {
      ...base,
      amount: String(kind === 'tips' ? e.tips : e.base_salary),
      date: to,
      from,
      to,
      name: e.description || '',
      hours: e.hours_worked ? String(e.hours_worked) : '',
    };
  }
  if (ref.type === 'expense') {
    const x = ref.expense;
    return {
      ...base,
      amount: String(x.amount),
      date: x.expense_date,
      name: x.name,
      category: x.category,
      source: x.payment_source,
    };
  }
  const s = ref.subscription;
  return {
    ...base,
    amount: String(s.amount),
    date: s.first_charge,
    name: s.name,
    source: s.payment_source,
    cycle: s.cycle,
    ended: Boolean(s.ended_on),
  };
};

const Choice = <T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) => (
  <div className="grid auto-cols-fr grid-flow-col rounded-[3px] border border-input p-0.5">
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        onClick={() => onChange(o.value)}
        className={cn(
          'rounded-[2px] px-3 py-1.5 text-sm transition-colors',
          value === o.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
);

const Field = ({ label, htmlFor, children, hint }: { label: string; htmlFor?: string; children: ReactNode; hint?: string }) => (
  <div className="space-y-1.5">
    <Label htmlFor={htmlFor} className="eyebrow">
      {label}
    </Label>
    {children}
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

interface EntrySheetProps {
  draft: EntryDraft | null;
  onClose: () => void;
  actions: LedgerActions;
}

export const EntrySheet = ({ draft, onClose, actions }: EntrySheetProps) => {
  const isMobile = useIsMobile();
  const currency = usePrefs((s) => s.currency);
  const [kind, setKind] = useState<RowKind>('salary');
  const [form, setForm] = useState<FormState>(blank('salary'));
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!draft) return;
    setKind(draft.kind);
    setForm(draft.mode === 'edit' ? fromRef(draft.kind, draft.ref) : blank(draft.kind));
    setConfirmDelete(false);
    setError(null);
  }, [draft]);

  const editing = draft?.mode === 'edit' ? draft.ref : null;
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const pickKind = (next: RowKind) => {
    setKind(next);
    setForm((f) => ({
      ...blank(next),
      amount: f.amount,
      date: f.date,
      from: f.from,
      to: f.to,
      name: next === 'tips' ? '' : f.name,
    }));
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) return setError('Enter an amount above zero.');
    if (kind === 'salary' || kind === 'tips') {
      if (!form.from || !form.to) return setError('Pick the from and to dates.');
      if (form.from > form.to) return setError('The from date has to be on or before the to date.');
    } else if (!form.date) {
      return setError('Pick a date.');
    }
    if ((kind === 'expense' || kind === 'subscription') && !form.name.trim()) return setError('Give it a name.');

    setSaving(true);
    let result: { error: unknown } = { error: null };
    const name = form.name.trim();

    if (kind === 'salary' || kind === 'tips') {
      const hours = Number(form.hours) || 0;
      if (editing?.type === 'income') {
        const e = editing.entry;
        result = await actions.updateEntry(e.id, {
          ...(kind === 'salary' ? { base_salary: amount, hours_worked: hours } : { tips: amount }),
          start_date: form.from,
          end_date: form.to,
          description: name || undefined,
        });
      } else {
        result = await actions.addEntry({
          start_date: form.from,
          end_date: form.to,
          hours_worked: kind === 'salary' ? hours : 0,
          extra_hours: 0,
          base_salary: kind === 'salary' ? amount : 0,
          tips: kind === 'tips' ? amount : 0,
          currency,
          description: name || undefined,
        });
      }
    } else if (kind === 'expense') {
      const input = {
        name,
        amount,
        category: form.category,
        payment_source: form.source,
        currency,
        expense_date: form.date,
        notes: null,
      };
      result =
        editing?.type === 'expense'
          ? await actions.updateExpense(editing.expense.id, input)
          : await actions.addExpense(input);
    } else {
      const previous = editing?.type === 'subscription' ? editing.subscription : null;
      const input = {
        name,
        amount,
        cycle: form.cycle,
        first_charge: form.date,
        payment_source: form.source,
        currency,
        ended_on: form.ended ? previous?.ended_on || todayKey() : null,
      };
      result = previous ? await actions.updateSubscription(previous.id, input) : await actions.addSubscription(input);
    }

    setSaving(false);
    if (!result.error) onClose();
  };

  const remove = async () => {
    if (!editing) return;
    if (!confirmDelete) return setConfirmDelete(true);
    setSaving(true);
    let result: { error: unknown };
    if (editing.type === 'income') result = await actions.deleteEntry(editing.entry.id);
    else if (editing.type === 'expense') result = await actions.deleteExpense(editing.expense.id);
    else result = await actions.deleteSubscription(editing.subscription.id);
    setSaving(false);
    if (!result.error) onClose();
  };

  const meta = KINDS.find((k) => k.kind === kind)!;
  const legacyCombined =
    editing?.type === 'income' && Number(editing.entry.base_salary) > 0 && Number(editing.entry.tips) > 0;

  return (
    <Sheet open={Boolean(draft)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className={cn(
          'flex flex-col gap-0 overflow-y-auto border-border bg-card p-0',
          isMobile ? 'max-h-[92vh] rounded-t-md' : 'w-full sm:max-w-md'
        )}
      >
        <SheetHeader className="space-y-1 px-6 pb-4 pt-6 text-left">
          <p className="eyebrow">{editing ? 'Edit entry' : 'New entry'}</p>
          <SheetTitle className="font-display text-3xl font-normal">{meta.label}</SheetTitle>
          <SheetDescription>{meta.hint}</SheetDescription>
        </SheetHeader>

        {!editing && (
          <div className="flex gap-1 border-b border-border px-6" role="tablist">
            {KINDS.map((k) => (
              <button
                key={k.kind}
                type="button"
                role="tab"
                aria-selected={kind === k.kind}
                onClick={() => pickKind(k.kind)}
                className={cn(
                  '-mb-px rounded-t-[3px] border border-b-0 px-3 py-2 text-sm transition-colors',
                  kind === k.kind
                    ? 'border-border bg-background font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                {k.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="flex flex-1 flex-col gap-5 bg-background px-6 py-6">
          <Field label={`Amount (${currency})`} htmlFor="amount">
            <Input
              id="amount"
              inputMode="decimal"
              type="number"
              step="0.01"
              min="0"
              autoFocus={!isMobile}
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => set('amount', e.target.value)}
              className="figure h-14 rounded-[3px] bg-card text-3xl"
            />
          </Field>

          {(kind === 'expense' || kind === 'subscription') && (
            <Field label={kind === 'expense' ? 'What was it' : 'Service'} htmlFor="name">
              <Input
                id="name"
                placeholder={kind === 'expense' ? 'Groceries at No Frills' : 'Spotify'}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className="rounded-[3px] bg-card"
              />
            </Field>
          )}

          {(kind === 'salary' || kind === 'tips') && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="From" htmlFor="from">
                <Input
                  id="from"
                  type="date"
                  value={form.from}
                  onChange={(e) => {
                    const from = e.target.value;
                    setForm((f) => ({ ...f, from, to: f.to && f.to < from ? from : f.to }));
                  }}
                  className="rounded-[3px] bg-card"
                />
              </Field>
              <Field label="To" htmlFor="to">
                <Input
                  id="to"
                  type="date"
                  value={form.to}
                  onChange={(e) => set('to', e.target.value)}
                  className="rounded-[3px] bg-card"
                />
              </Field>
            </div>
          )}

          {(kind === 'salary' || kind === 'expense' || kind === 'subscription') && (
          <div className={cn('grid gap-4', kind === 'salary' ? 'grid-cols-1' : 'grid-cols-2')}>
            {(kind === 'expense' || kind === 'subscription') && (
              <Field label={kind === 'subscription' ? 'First charge' : 'Date'} htmlFor="date">
                <Input
                  id="date"
                  type="date"
                  value={form.date}
                  onChange={(e) => set('date', e.target.value)}
                  className="rounded-[3px] bg-card"
                />
              </Field>
            )}
            {kind === 'salary' && (
              <Field label="Hours (optional)" htmlFor="hours">
                <Input
                  id="hours"
                  type="number"
                  inputMode="decimal"
                  step="0.25"
                  min="0"
                  value={form.hours}
                  onChange={(e) => set('hours', e.target.value)}
                  className="figure rounded-[3px] bg-card"
                />
              </Field>
            )}
            {kind === 'expense' && (
              <Field label="Category" htmlFor="category">
                <select
                  id="category"
                  value={form.category}
                  onChange={(e) => set('category', e.target.value as ExpenseCategory)}
                  className="h-10 w-full rounded-[3px] border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            {kind === 'subscription' && (
              <Field label="Repeats">
                <select
                  value={form.cycle}
                  onChange={(e) => set('cycle', e.target.value as BillingCycle)}
                  className="h-10 w-full rounded-[3px] border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </Field>
            )}
          </div>
          )}

          {(kind === 'expense' || kind === 'subscription') && (
            <Field
              label="Paid with"
              hint={form.source === 'tips' ? 'Comes out of the cash in your pocket.' : 'Comes out of your bank account.'}
            >
              <Choice
                value={form.source}
                onChange={(v) => set('source', v)}
                options={[
                  { value: 'tips', label: 'Cash' },
                  { value: 'bank', label: 'Card' },
                ]}
              />
            </Field>
          )}

          {(kind === 'salary' || kind === 'tips') && (
            <Field label="Note (optional)" htmlFor="note">
              <Input
                id="note"
                placeholder={kind === 'salary' ? 'Night shifts' : 'Friday close'}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className="rounded-[3px] bg-card"
              />
            </Field>
          )}

          {kind === 'subscription' && editing && (
            <label className="flex items-center justify-between gap-4 rounded-[3px] border border-input bg-card px-3 py-2.5 text-sm">
              <span>
                Cancelled
                <span className="block text-xs text-muted-foreground">Stops future charges. Past ones stay.</span>
              </span>
              <input
                type="checkbox"
                checked={form.ended}
                onChange={(e) => set('ended', e.target.checked)}
                className="h-4 w-4 accent-[hsl(var(--stamp))]"
              />
            </label>
          )}

          {legacyCombined && (
            <p className="text-xs text-muted-foreground">
              This paycheque also has {kind === 'salary' ? 'tips' : 'a salary amount'} on it. That part stays as it is.
            </p>
          )}

          {error && <p className="text-sm ink-out">{error}</p>}

          <div className="mt-auto flex items-center gap-3 pt-2">
            {editing && (
              <Button
                type="button"
                variant="ghost"
                onClick={remove}
                disabled={saving}
                className={cn('rounded-[3px]', confirmDelete && 'text-destructive hover:text-destructive')}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {confirmDelete ? 'Tap again to delete' : 'Delete'}
              </Button>
            )}
            <Button type="submit" disabled={saving} className="ml-auto h-11 rounded-[3px] px-6">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? 'Save changes' : 'Add to ledger'}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
};
