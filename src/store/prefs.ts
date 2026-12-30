import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isWeekStartsOn, type WeekStartsOn } from '@/lib/dates';

export type Currency = 'CAD' | 'USD';

const legacyCurrency = (): Currency => {
  try {
    const raw = localStorage.getItem('salary-tracker-student-prefs');
    const value = raw ? JSON.parse(raw).preferred_currency : null;
    return value === 'USD' ? 'USD' : 'CAD';
  } catch {
    return 'CAD';
  }
};

interface PrefsState {
  currency: Currency;
  weekStartsOn: WeekStartsOn;
  setCurrency: (currency: Currency) => void;
  setWeekStartsOn: (weekStartsOn: WeekStartsOn) => void;
}

// The hosted profiles table has no currency or week-start column, so these live on the device only.
export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      currency: legacyCurrency(),
      weekStartsOn: 1,
      setCurrency: (currency) => set({ currency }),
      setWeekStartsOn: (weekStartsOn) => set({ weekStartsOn }),
    }),
    {
      name: 'salary-tracker-prefs',
      merge: (persisted, current) => {
        const saved = (persisted || {}) as Partial<PrefsState>;
        return {
          ...current,
          ...saved,
          weekStartsOn: isWeekStartsOn(saved.weekStartsOn) ? saved.weekStartsOn : current.weekStartsOn,
        };
      },
    }
  )
);
