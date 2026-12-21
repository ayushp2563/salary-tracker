import { cn, formatCurrency } from '@/lib/utils';
import { usePrefs } from '@/store/prefs';

interface MoneyProps {
  value: number;
  signed?: boolean;
  ink?: boolean;
  className?: string;
}

export const Money = ({ value, signed = false, ink = false, className }: MoneyProps) => {
  const currency = usePrefs((s) => s.currency);
  const sign = signed ? (value > 0 ? '+' : value < 0 ? '−' : '') : value < 0 ? '−' : '';
  return (
    <span
      className={cn(
        'figure whitespace-nowrap',
        ink && value > 0 && 'ink-in',
        ink && value < 0 && 'ink-out',
        className
      )}
    >
      {sign}
      {formatCurrency(Math.abs(value), currency)}
    </span>
  );
};
