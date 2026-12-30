import { useEffect, useMemo, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  formatPeriod,
  isInMonth,
  monthName,
  todayKey,
  WEEKDAY_NAMES,
  weekEnd,
  weekStart,
  weeksInMonth,
  type MonthRef,
  type WeekStartsOn,
} from '@/lib/dates';
import type { WeekHours } from '@/hooks/useWeeklyHours';

interface HoursPanelProps {
  month: MonthRef;
  weeks: WeekHours[];
  weekStartsOn: WeekStartsOn;
  loading: boolean;
  available: boolean;
  onWeekStartsOnChange: (day: WeekStartsOn) => void;
  onSave: (start: string, hours: number, note: string | null) => Promise<{ error: unknown }>;
  onDelete: (start: string) => Promise<{ error: unknown }>;
}

export const HoursPanel = ({
  month,
  weeks,
  weekStartsOn,
  loading,
  available,
  onWeekStartsOnChange,
  onSave,
  onDelete,
}: HoursPanelProps) => {
  const monthWeeks = useMemo(() => weeksInMonth(month, weekStartsOn), [month, weekStartsOn]);
  const byStart = useMemo(() => new Map(weeks.map((w) => [w.weekStart, w])), [weeks]);
  const monthTotal = monthWeeks.reduce((sum, start) => sum + (byStart.get(start)?.hours || 0), 0);
  const logged = monthWeeks.filter((start) => byStart.has(start)).length;
  const thisWeek = weekStart(todayKey(), weekStartsOn);
  const startName = WEEKDAY_NAMES[weekStartsOn];
  const endName = WEEKDAY_NAMES[(weekStartsOn + 6) % 7];

  const defaultWeek = monthWeeks.includes(thisWeek) ? thisWeek : monthWeeks[monthWeeks.length - 1] || thisWeek;
  const [selected, setSelected] = useState(defaultWeek);
  const selectedWeek = byStart.get(selected);
  const [hours, setHours] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelected(defaultWeek);
  }, [defaultWeek]);

  useEffect(() => {
    setHours(selectedWeek ? String(selectedWeek.hours) : '');
    setNote(selectedWeek?.note || '');
    setConfirmDelete(false);
    setError(null);
  }, [selected, selectedWeek]);

  const pickWeek = (day: string) => setSelected(weekStart(day, weekStartsOn));

  const submit = async () => {
    const value = Number(hours);
    if (!Number.isFinite(value) || value < 0) return setError('Enter hours of zero or more.');
    if (value === 0 && !byStart.has(selected)) return setError('Enter the hours you worked this week.');
    setSaving(true);
    const result = value === 0 ? await onDelete(selected) : await onSave(selected, value, note.trim() || null);
    setSaving(false);
    if (result.error) setError('Could not save this week.');
  };

  const remove = async () => {
    if (!confirmDelete) return setConfirmDelete(true);
    setSaving(true);
    const result = await onDelete(selected);
    setSaving(false);
    if (!result.error) {
      setHours('');
      setNote('');
      setConfirmDelete(false);
    }
  };

  const selectedLogged = byStart.has(selected);

  return (
    <section className="animate-slip space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-foreground/60 pb-6">
        <div>
          <p className="eyebrow">Hours · {monthName(month)}</p>
          <p className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
            <span className="figure">{monthTotal % 1 === 0 ? monthTotal : monthTotal.toFixed(2)}</span>
            <span className="ml-2 text-2xl text-muted-foreground">h this month</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {logged} of {monthWeeks.length} weeks logged. Each week runs {startName} to {endName}.
          </p>
        </div>
        <label className="space-y-1.5">
          <span className="eyebrow block">Week starts on</span>
          <select
            value={weekStartsOn}
            onChange={(e) => onWeekStartsOnChange(Number(e.target.value) as WeekStartsOn)}
            className="h-10 rounded-[3px] border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {WEEKDAY_NAMES.map((name, day) => (
              <option key={name} value={day}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!available ? (
        <div className="border border-dashed border-foreground/40 px-6 py-12 text-center">
          <p className="font-display text-xl">Hours tracking isn’t available yet.</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            The hours table isn’t on this database. Salary and tips still save as usual.
          </p>
        </div>
      ) : (
        <>
          <form
            className="receipt space-y-5 px-6 pb-8 pt-6"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">{selectedLogged ? 'Edit week' : 'Log a week'}</p>
                <p className="mt-2 font-display text-2xl leading-none">{formatPeriod(selected, weekEnd(selected))}</p>
              </div>
              {selected === thisWeek && <span className="stamp">This week</span>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="week" className="eyebrow">
                  Week of
                </Label>
                <Input
                  id="week"
                  type="date"
                  value={selected}
                  onChange={(e) => e.target.value && pickWeek(e.target.value)}
                  className="rounded-[3px] bg-background"
                />
                <p className="text-xs text-muted-foreground">Any day in the week. It snaps to {startName}.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="week-hours" className="eyebrow">
                  Hours worked
                </Label>
                <Input
                  id="week-hours"
                  type="number"
                  inputMode="decimal"
                  step="0.25"
                  min="0"
                  placeholder="0"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="figure h-11 rounded-[3px] bg-background text-2xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="week-note" className="eyebrow">
                Note (optional)
              </Label>
              <Input
                id="week-note"
                placeholder="Closing shifts, training…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="rounded-[3px] bg-background"
              />
            </div>

            {error && <p className="text-sm ink-out">{error}</p>}

            <div className="flex items-center gap-3">
              {selectedLogged && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={remove}
                  disabled={saving}
                  className={cn('rounded-[3px]', confirmDelete && 'text-destructive hover:text-destructive')}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {confirmDelete ? 'Tap again to clear' : 'Clear week'}
                </Button>
              )}
              <Button type="submit" disabled={saving || loading} className="ml-auto h-11 rounded-[3px] px-6">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {selectedLogged ? 'Save week' : 'Add week'}
              </Button>
            </div>
          </form>

          <div className="border border-border bg-card">
            <div className="flex h-10 items-center border-b border-foreground/60 px-5">
              <span className="eyebrow flex-1">Week</span>
              <span className="eyebrow w-20 text-right">Hours</span>
            </div>
            <div className="ruled min-h-[14rem]">
              {loading ? (
                <p className="flex h-40 items-center justify-center text-sm text-muted-foreground">Loading hours…</p>
              ) : (
                <ol>
                  {[...monthWeeks].reverse().map((start) => {
                    const week = byStart.get(start);
                    const active = start === selected;
                    return (
                      <li key={start}>
                        <button
                          type="button"
                          onClick={() => setSelected(start)}
                          className={cn(
                            'flex h-14 w-full items-center px-5 text-left transition-colors hover:bg-foreground/[0.035]',
                            active && 'bg-foreground/[0.05]'
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-[15px]">{formatPeriod(start, weekEnd(start))}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {week?.note || (week ? 'Logged' : 'Not logged yet')}
                              {isInMonth(todayKey(), month) && start === thisWeek ? ' · this week' : ''}
                            </span>
                          </span>
                          <span className={cn('figure w-20 text-right text-[15px]', !week && 'text-muted-foreground')}>
                            {week ? `${week.hours % 1 === 0 ? week.hours : week.hours.toFixed(2)} h` : '—'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
