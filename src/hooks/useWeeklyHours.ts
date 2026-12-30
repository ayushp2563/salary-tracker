import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { subscribeToTable } from '@/lib/realtime';
import { weekStart, type DayKey, type WeekStartsOn } from '@/lib/dates';

export interface HoursRow {
  id: string;
  user_id: string;
  date: string;
  hours_worked: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeekHours {
  weekStart: DayKey;
  hours: number;
  note: string | null;
  ids: string[];
}

const isMissingTable = (error: unknown) => {
  const message =
    typeof error === 'object' && error && 'message' in error ? String((error as { message?: string }).message || '') : '';
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code?: string }).code || '') : '';
  return code === '42P01' || /relation .*daily_hours.* does not exist/i.test(message);
};

export const weeksFromRows = (rows: HoursRow[], startsOn: WeekStartsOn): WeekHours[] => {
  const map = new Map<DayKey, WeekHours>();
  rows.forEach((row) => {
    const start = weekStart(row.date, startsOn);
    const current = map.get(start) || { weekStart: start, hours: 0, note: null, ids: [] };
    current.hours += Number(row.hours_worked) || 0;
    current.ids.push(row.id);
    if (row.description && !current.note) current.note = row.description;
    map.set(start, current);
  });
  return Array.from(map.values()).sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1));
};

export const useWeeklyHours = (startsOn: WeekStartsOn) => {
  const { user } = useAuth();
  const [rows, setRows] = useState<HoursRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(true);

  const fetchRows = useCallback(async () => {
    if (!user) {
      setRows([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('daily_hours')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false });
    if (error) {
      if (isMissingTable(error)) {
        setAvailable(false);
        setRows([]);
      } else {
        toast({ title: 'Could not load hours', description: error.message, variant: 'destructive' });
      }
    } else {
      setAvailable(true);
      setRows((data as HoursRow[]) || []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  useEffect(() => {
    if (!user || !available) return;
    return subscribeToTable({
      name: `daily_hours_shared_${user.id}`,
      table: 'daily_hours',
      filter: `user_id=eq.${user.id}`,
      onEvent: () => {
        fetchRows();
      },
    });
  }, [user, available, fetchRows]);

  const saveWeek = async (start: DayKey, hours: number, note: string | null) => {
    if (!user) return { error: 'Not signed in' };
    if (!available) return { error: 'Hours table is not available' };

    const existing = rows.filter((row) => weekStart(row.date, startsOn) === start);
    const keep = existing.find((row) => row.date === start);
    const extras = existing.filter((row) => row.id !== keep?.id);

    try {
      if (keep) {
        const { error } = await supabase
          .from('daily_hours')
          .update({ hours_worked: hours, description: note, updated_at: new Date().toISOString() })
          .eq('id', keep.id)
          .eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('daily_hours').insert([
          {
            user_id: user.id,
            date: start,
            hours_worked: hours,
            description: note,
          },
        ]);
        if (error) throw error;
      }

      if (extras.length) {
        const { error } = await supabase
          .from('daily_hours')
          .delete()
          .in(
            'id',
            extras.map((row) => row.id)
          )
          .eq('user_id', user.id);
        if (error) throw error;
      }

      await fetchRows();
      return { error: null };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Could not save hours';
      toast({ title: 'Could not save hours', description: message, variant: 'destructive' });
      return { error };
    }
  };

  const deleteWeek = async (start: DayKey) => {
    if (!user) return { error: 'Not signed in' };
    const ids = rows.filter((row) => weekStart(row.date, startsOn) === start).map((row) => row.id);
    if (!ids.length) return { error: null };
    const { error } = await supabase.from('daily_hours').delete().in('id', ids).eq('user_id', user.id);
    if (error) {
      toast({ title: 'Could not delete hours', description: error.message, variant: 'destructive' });
      return { error };
    }
    setRows((prev) => prev.filter((row) => !ids.includes(row.id)));
    return { error: null };
  };

  return {
    rows,
    weeks: weeksFromRows(rows, startsOn),
    loading,
    available,
    saveWeek,
    deleteWeek,
    refetch: fetchRows,
  };
};
