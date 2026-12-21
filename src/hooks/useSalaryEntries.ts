import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { isLedgerMarkerEntry } from '@/lib/expenseStorage';
import { subscribeToTable } from '@/lib/realtime';

export interface SalaryEntry {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  hours_worked: number;
  extra_hours: number;
  base_salary: number;
  tips: number;
  currency: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export type SalaryEntryInput = Omit<SalaryEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>;

const errorMessage = (error: unknown, fallback: string) =>
  error && typeof error === 'object' && 'message' in error ? String((error as { message: string }).message) : fallback;

export const useSalaryEntries = () => {
  const [entries, setEntries] = useState<SalaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchEntries = useCallback(async () => {
    if (!user) {
      setEntries([]);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('salary_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('start_date', { ascending: false });
      if (error) throw error;
      setEntries(((data as SalaryEntry[]) || []).filter((entry) => !isLedgerMarkerEntry(entry)));
    } catch (error) {
      toast({ title: 'Could not load income', description: errorMessage(error, ''), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    if (!user) return;
    return subscribeToTable({
      name: `salary_entries_shared_${user.id}`,
      table: 'salary_entries',
      filter: `user_id=eq.${user.id}`,
      onEvent: (payload) => {
        if (payload.eventType === 'DELETE') {
          setEntries((prev) => prev.filter((e) => e.id !== payload.old?.id));
          return;
        }
        const entry = payload.new as SalaryEntry;
        if (isLedgerMarkerEntry(entry)) return;
        setEntries((prev) => [entry, ...prev.filter((e) => e.id !== entry.id)]);
      },
    });
  }, [user]);

  const addEntry = async (input: SalaryEntryInput) => {
    if (!user) return { data: null, error: 'Not signed in' };
    const { data, error } = await supabase
      .from('salary_entries')
      .insert([{ ...input, user_id: user.id }])
      .select()
      .single();
    if (error) {
      toast({ title: 'Could not save', description: error.message, variant: 'destructive' });
      return { data: null, error };
    }
    setEntries((prev) => [data as SalaryEntry, ...prev.filter((e) => e.id !== data.id)]);
    return { data: data as SalaryEntry, error: null };
  };

  const updateEntry = async (id: string, updates: Partial<SalaryEntryInput>) => {
    if (!user) return { data: null, error: 'Not signed in' };
    const { data, error } = await supabase
      .from('salary_entries')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) {
      toast({ title: 'Could not update', description: error.message, variant: 'destructive' });
      return { data: null, error };
    }
    setEntries((prev) => prev.map((e) => (e.id === id ? (data as SalaryEntry) : e)));
    return { data: data as SalaryEntry, error: null };
  };

  const deleteEntry = async (id: string) => {
    if (!user) return { error: 'Not signed in' };
    const { error } = await supabase.from('salary_entries').delete().eq('id', id).eq('user_id', user.id);
    if (error) {
      toast({ title: 'Could not delete', description: error.message, variant: 'destructive' });
      return { error };
    }
    setEntries((prev) => prev.filter((e) => e.id !== id));
    return { error: null };
  };

  return { entries, loading, addEntry, updateEntry, deleteEntry, refetch: fetchEntries };
};
