import { useSalaryEntries } from './useSalaryEntries';
import { useExpenses } from './useExpenses';
import { useSubscriptions } from './useSubscriptions';

export const useLedger = () => {
  const income = useSalaryEntries();
  const expenses = useExpenses();
  const subs = useSubscriptions();

  return {
    loading: income.loading || expenses.loading || subs.loading,
    income: income.entries,
    expenses: expenses.expenses,
    subscriptions: subs.subscriptions,
    actions: {
      addEntry: income.addEntry,
      updateEntry: income.updateEntry,
      deleteEntry: income.deleteEntry,
      addExpense: expenses.addExpense,
      updateExpense: expenses.updateExpense,
      deleteExpense: expenses.deleteExpense,
      addSubscription: subs.addSubscription,
      updateSubscription: subs.updateSubscription,
      deleteSubscription: subs.deleteSubscription,
    },
  };
};

export type LedgerActions = ReturnType<typeof useLedger>['actions'];
