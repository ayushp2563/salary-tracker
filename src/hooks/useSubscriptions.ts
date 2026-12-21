import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { subscribeToTable } from '@/lib/realtime';
import { isSubscriptionEntry, parseSubscription, subscriptionToRow } from '@/lib/subscriptionStorage';
import type { SalaryEntry } from './useSalaryEntries';
import type { Subscription, SubscriptionInput } from '@/types/subscription';

export const useSubscriptions = () => {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSubscriptions = useCallback(async () => {
    if (!user) {
      setSubscriptions([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('salary_entries')
      .select('*')
      .eq('user_id', user.id)
      .like('description', '__SUBSCRIPTION__:%');
    if (error) {
      toast({ title: 'Could not load subscriptions', description: error.message, variant: 'destructive' });
    } else {
      setSubscriptions(
        ((data as SalaryEntry[]) || []).map(parseSubscription).filter((s): s is Subscription => Boolean(s))
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  useEffect(() => {
    if (!user) return;
    return subscribeToTable({
      name: `subscriptions_shared_${user.id}`,
      table: 'salary_entries',
      filter: `user_id=eq.${user.id}`,
      onEvent: (payload) => {
        if (payload.eventType === 'DELETE') {
          setSubscriptions((prev) => prev.filter((s) => s.id !== payload.old?.id));
          return;
        }
        const entry = payload.new as SalaryEntry;
        if (!isSubscriptionEntry(entry)) return;
        const parsed = parseSubscription(entry);
        if (parsed) setSubscriptions((prev) => [parsed, ...prev.filter((s) => s.id !== parsed.id)]);
      },
    });
  }, [user]);

  const addSubscription = async (input: SubscriptionInput) => {
    if (!user) return { error: 'Not signed in' };
    const { data, error } = await supabase
      .from('salary_entries')
      .insert([{ ...subscriptionToRow(input), user_id: user.id }])
      .select()
      .single();
    if (error) {
      toast({ title: 'Could not save subscription', description: error.message, variant: 'destructive' });
      return { error };
    }
    const parsed = parseSubscription(data as SalaryEntry);
    if (parsed) setSubscriptions((prev) => [parsed, ...prev.filter((s) => s.id !== parsed.id)]);
    return { error: null };
  };

  const updateSubscription = async (id: string, input: SubscriptionInput) => {
    if (!user) return { error: 'Not signed in' };
    const { data, error } = await supabase
      .from('salary_entries')
      .update({ ...subscriptionToRow(input), updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) {
      toast({ title: 'Could not update subscription', description: error.message, variant: 'destructive' });
      return { error };
    }
    const parsed = parseSubscription(data as SalaryEntry);
    if (parsed) setSubscriptions((prev) => prev.map((s) => (s.id === id ? parsed : s)));
    return { error: null };
  };

  const deleteSubscription = async (id: string) => {
    if (!user) return { error: 'Not signed in' };
    const { error } = await supabase.from('salary_entries').delete().eq('id', id).eq('user_id', user.id);
    if (error) {
      toast({ title: 'Could not delete subscription', description: error.message, variant: 'destructive' });
      return { error };
    }
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
    return { error: null };
  };

  return { subscriptions, loading, addSubscription, updateSubscription, deleteSubscription };
};
