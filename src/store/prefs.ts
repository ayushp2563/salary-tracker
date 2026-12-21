import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
  setCurrency: (currency: Currency) => void;
}

// The hosted profiles table has no currency column, so this lives on the device only.
export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      currency: legacyCurrency(),
      setCurrency: (currency) => set({ currency }),
    }),
    { name: 'salary-tracker-prefs' }
  )
);
