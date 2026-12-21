import { Link } from 'react-router-dom';
import { Wordmark } from '@/components/app/AppHeader';

interface LandingPageProps {
  onGetStarted: () => void;
}

const SAMPLE = [
  { day: '01', title: 'Paycheque', note: 'Salary · 38 h', amount: '+1,240.00', tone: 'ink-in' },
  { day: '03', title: 'Friday tips', note: 'Tips', amount: '+86.50', tone: 'ink-in' },
  { day: '04', title: 'Spotify', note: 'Auto · card', amount: '−11.99', tone: 'ink-out', stamp: true },
  { day: '06', title: 'Groceries', note: 'Spend · cash', amount: '−42.18', tone: 'ink-out' },
  { day: '09', title: 'Bus pass', note: 'Spend · card', amount: '−128.75', tone: 'ink-out' },
];

const RULES = [
  {
    n: 'i.',
    title: 'Tips are cash.',
    body: 'Tips go in your pocket. Cash purchases come out of it, so you always know what you are carrying.',
  },
  {
    n: 'ii.',
    title: 'Subscriptions write themselves.',
    body: 'Add a subscription once. Every charge appears on its date, and you see what it costs you each year.',
  },
  {
    n: 'iii.',
    title: 'One number per month.',
    body: 'Salary plus tips, minus spending and subscriptions. That is what you kept. No charts to decode.',
  },
];

const LandingPage = ({ onGetStarted }: LandingPageProps) => (
  <div className="min-h-screen">
    <header className="border-b border-foreground/70">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Wordmark />
        <button onClick={onGetStarted} className="text-sm underline decoration-stamp decoration-2 underline-offset-4">
          Sign in
        </button>
      </div>
    </header>

    <main className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="animate-slip">
          <p className="eyebrow">A ledger for people paid by the hour</p>
          <h1 className="mt-5 font-display text-5xl leading-[1.02] sm:text-7xl">
            Every dollar,
            <br />
            <span className="text-stamp">written down.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">
            Track paycheques, tips, cash spending and subscriptions. Each month gets one page.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <button
              onClick={onGetStarted}
              className="h-12 rounded-[3px] bg-foreground px-7 text-sm font-medium text-background transition-transform hover:-translate-y-0.5"
            >
              Open your ledger
            </button>
            <span className="text-sm text-muted-foreground">Free. Email sign-in.</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm rotate-[1.5deg]">
          <div className="receipt px-6 pb-8 pt-6">
            <div className="flex justify-between">
              <p className="eyebrow">Statement</p>
              <p className="eyebrow">Dec 2026</p>
            </div>
            <ol className="mt-5 divide-y divide-dashed divide-border">
              {SAMPLE.map((row) => (
                <li key={row.day + row.title} className="flex items-center gap-3 py-2.5">
                  <span className="figure w-6 text-xs text-muted-foreground">{row.day}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm">{row.title}</span>
                    <span className="block text-[11px] text-muted-foreground">{row.note}</span>
                  </span>
                  {row.stamp && <span className="stamp">Auto</span>}
                  <span className={`figure text-sm ${row.tone}`}>{row.amount}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 border-t border-foreground/70 pt-3">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-lg">You kept</span>
                <span className="figure text-2xl font-medium">$1,143.58</span>
              </div>
            </div>
          </div>
          <span className="stamp absolute -right-3 top-10 rotate-[8deg] bg-background px-2 py-1 text-xs">Sample</span>
        </div>
      </section>

      <section className="grid gap-0 border-t border-foreground/70 md:grid-cols-3">
        {RULES.map((rule, i) => (
          <article
            key={rule.n}
            className={`py-8 md:px-8 ${i > 0 ? 'border-t border-border md:border-l md:border-t-0' : 'md:pl-0'}`}
          >
            <p className="figure text-sm text-stamp">{rule.n}</p>
            <h2 className="mt-3 font-display text-2xl">{rule.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{rule.body}</p>
          </article>
        ))}
      </section>
    </main>

    <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-6 text-xs text-muted-foreground sm:px-6">
      <span>© {new Date().getFullYear()} Salary Tracker</span>
      <nav className="flex gap-5">
        <Link to="/privacy-policy" className="hover:text-foreground">
          Privacy
        </Link>
        <Link to="/terms" className="hover:text-foreground">
          Terms
        </Link>
      </nav>
    </footer>
  </div>
);

export default LandingPage;
