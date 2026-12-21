import type { SalaryEntry } from '@/hooks/useSalaryEntries';
import type { BillingCycle, Subscription, SubscriptionInput } from '@/types/subscription';
import type { PaymentSource } from '@/types/expense';
import { SUBSCRIPTION_MARKER } from './expenseStorage';

type StoredSubscription = {
  name: string;
  amount: number;
  cycle: BillingCycle;
  ended_on: string | null;
  payment_source: PaymentSource;
};

export const isSubscriptionEntry = (entry: Pick<SalaryEntry, 'description'>) =>
  (entry.description || '').startsWith(SUBSCRIPTION_MARKER);

export const parseSubscription = (entry: SalaryEntry): Subscription | null => {
  if (!isSubscriptionEntry(entry)) return null;
  let stored: Partial<StoredSubscription> = {};
  try {
    stored = JSON.parse((entry.description || '').slice(SUBSCRIPTION_MARKER.length) || '{}');
  } catch {
    return null;
  }
  return {
    id: entry.id,
    user_id: entry.user_id,
    name: stored.name || 'Subscription',
    amount: Number(stored.amount) || 0,
    cycle: stored.cycle === 'weekly' || stored.cycle === 'yearly' ? stored.cycle : 'monthly',
    first_charge: entry.start_date,
    ended_on: stored.ended_on ?? null,
    payment_source: stored.payment_source === 'tips' ? 'tips' : 'bank',
    currency: entry.currency || 'CAD',
    created_at: entry.created_at,
    updated_at: entry.updated_at,
  };
};

export const subscriptionToRow = (input: SubscriptionInput) => {
  const stored: StoredSubscription = {
    name: input.name,
    amount: Number(input.amount) || 0,
    cycle: input.cycle,
    ended_on: input.ended_on,
    payment_source: input.payment_source,
  };
  return {
    start_date: input.first_charge,
    end_date: input.first_charge,
    hours_worked: 0,
    extra_hours: 0,
    base_salary: 0,
    tips: 0,
    currency: input.currency,
    description: `${SUBSCRIPTION_MARKER}${JSON.stringify(stored)}`,
  };
};
