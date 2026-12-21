import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { Wordmark } from '@/components/app/AppHeader';
import { cn } from '@/lib/utils';

interface AuthFormProps {
  onBack?: () => void;
}

type Mode = 'signin' | 'signup';

const AuthForm = ({ onBack }: AuthFormProps) => {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ email: '', password: '', fullName: '' });

  const update = (field: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.email || !form.password || (mode === 'signup' && !form.fullName)) {
      setError('Fill in every field.');
      return;
    }
    if (mode === 'signup' && form.password.length < 6) {
      setError('Use at least 6 characters for the password.');
      return;
    }
    setIsLoading(true);
    const { error: authError } =
      mode === 'signin' ? await signIn(form.email, form.password) : await signUp(form.email, form.password, form.fullName);
    setIsLoading(false);
    if (!authError) setForm({ email: '', password: '', fullName: '' });
  };

  const field = 'h-11 rounded-[3px] bg-background';

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-foreground/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Wordmark />
          {onBack && (
            <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          )}
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="receipt w-full max-w-sm animate-slip px-7 pb-9 pt-7">
          <p className="eyebrow">{mode === 'signin' ? 'Welcome back' : 'New ledger'}</p>
          <h1 className="mt-2 font-display text-3xl">{mode === 'signin' ? 'Sign in' : 'Create an account'}</h1>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <Label htmlFor="fullName" className="eyebrow">
                  Name
                </Label>
                <Input id="fullName" autoComplete="name" value={form.fullName} onChange={update('fullName')} className={field} disabled={isLoading} />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="eyebrow">
                Email
              </Label>
              <Input id="email" type="email" autoComplete="email" value={form.email} onChange={update('email')} className={field} disabled={isLoading} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="eyebrow">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={update('password')}
                className={field}
                disabled={isLoading}
              />
            </div>

            {error && <p className="text-sm ink-out">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-11 w-full items-center justify-center rounded-[3px] bg-foreground text-sm font-medium text-background disabled:opacity-60"
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div className="perforation my-7" />

          <p className="text-center text-sm text-muted-foreground">
            {mode === 'signin' ? 'No account yet?' : 'Already have one?'}{' '}
            <button
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError(null);
              }}
              className={cn('font-medium text-foreground underline decoration-stamp decoration-2 underline-offset-4')}
            >
              {mode === 'signin' ? 'Create one' : 'Sign in'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default AuthForm;
