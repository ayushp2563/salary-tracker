import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/components/ThemeProvider';
import { usePrefs, type Currency } from '@/store/prefs';
import { currentMonth, monthName, sameMonth, shiftMonth, WEEKDAY_NAMES, type MonthRef, type WeekStartsOn } from '@/lib/dates';
import { cn } from '@/lib/utils';

export type View = 'ledger' | 'hours' | 'subscriptions';

interface AppHeaderProps {
  view: View;
  onViewChange: (view: View) => void;
  month: MonthRef;
  onMonthChange: (month: MonthRef) => void;
}

export const Wordmark = ({ className }: { className?: string }) => (
  <span className={cn('flex items-center gap-2.5', className)}>
    <span className="grid h-8 w-8 place-items-center rounded-[3px] bg-foreground font-display text-lg leading-none text-background">
      S
    </span>
    <span className="font-display text-xl leading-none">Salary Tracker</span>
  </span>
);

export const AppHeader = ({ view, onViewChange, month, onMonthChange }: AppHeaderProps) => {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { currency, setCurrency, weekStartsOn, setWeekStartsOn } = usePrefs();
  const isDark =
    theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const atToday = sameMonth(month, currentMonth());

  return (
    <header className="border-b border-foreground/70">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Wordmark />

        <nav className="hidden items-center gap-6 text-sm sm:flex" aria-label="Sections">
          {(['ledger', 'hours', 'subscriptions'] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => onViewChange(v)}
              aria-current={view === v ? 'page' : undefined}
              className={cn(
                'border-b-2 pb-0.5 capitalize transition-colors',
                view === v ? 'border-stamp text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {v}
            </button>
          ))}
        </nav>

        <DropdownMenu>
          <DropdownMenuTrigger
            className="grid h-9 w-9 place-items-center rounded-[3px] border border-border transition-colors hover:bg-foreground/5"
            aria-label="Menu"
          >
            <MoreHorizontal className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 rounded-[3px]">
            <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="eyebrow">Currency</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={currency} onValueChange={(v) => setCurrency(v as Currency)}>
              <DropdownMenuRadioItem value="CAD">Canadian dollar (CAD)</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="USD">US dollar (USD)</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="eyebrow">Week starts on</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={String(weekStartsOn)}
              onValueChange={(v) => setWeekStartsOn(Number(v) as WeekStartsOn)}
            >
              {WEEKDAY_NAMES.map((name, day) => (
                <DropdownMenuRadioItem key={name} value={String(day)}>
                  {name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setTheme(isDark ? 'light' : 'dark')}>
              {isDark ? 'Day paper' : 'Night paper'}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => signOut()}>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className={cn('border-t border-border', view === 'subscriptions' && 'sm:hidden')}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className={cn('flex items-center gap-1', view === 'subscriptions' && 'invisible')}>
            <button
              onClick={() => onMonthChange(shiftMonth(month, -1))}
              className="grid h-8 w-8 place-items-center rounded-[3px] hover:bg-foreground/5"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="figure min-w-[8.5rem] text-center text-sm uppercase tracking-wider">
              {monthName(month)} {month.year}
            </span>
            <button
              onClick={() => onMonthChange(shiftMonth(month, 1))}
              className="grid h-8 w-8 place-items-center rounded-[3px] hover:bg-foreground/5"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {!atToday && (
              <button
                onClick={() => onMonthChange(currentMonth())}
                className="ml-2 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                This month
              </button>
            )}
          </div>

          <nav className="flex items-center gap-4 text-sm sm:hidden" aria-label="Sections">
            {(['ledger', 'hours', 'subscriptions'] as View[]).map((v) => (
              <button
                key={v}
                onClick={() => onViewChange(v)}
                aria-current={view === v ? 'page' : undefined}
                className={cn(
                  'border-b-2 pb-0.5 capitalize',
                  view === v ? 'border-stamp text-foreground' : 'border-transparent text-muted-foreground'
                )}
              >
                {v === 'subscriptions' ? 'Subs' : v}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
};
