import type { PaymentSource } from './expense';

export type BillingCycle = 'weekly' | 'monthly' | 'yearly';

export interface Subscription {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  cycle: BillingCycle;
  first_charge: string;
  ended_on: string | null;
  payment_source: PaymentSource;
  currency: string;
  created_at: string;
  updated_at: string;
}

export type SubscriptionInput = Pick<
  Subscription,
  'name' | 'amount' | 'cycle' | 'first_charge' | 'ended_on' | 'payment_source' | 'currency'
>;

export const CYCLE_LABEL: Record<BillingCycle, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};
