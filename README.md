# Salary Tracker

Earnings and expenses dashboard built with React, Supabase and PostgreSQL (Vite, TypeScript, Tailwind CSS). I planned the work and had an AI coding agent implement it across six pull requests; I reviewed and tested every change, including the expenses-table migration with row-level security.

Personal salary, tips, expenses and budget tracker. Paycheques and tips are income. Each expense is tagged as paid from tips or from bank income, and the dashboard shows what is left in each pool.

Live demo: https://salarytracker.vercel.app/

**Ayush Prajapati** · [prajapatiayush.in](https://prajapatiayush.in) · [github.com/ayushp2563](https://github.com/ayushp2563)

## What it does

Each month is one ledger page. Signed-in users read and write only their own rows through Supabase Auth; row-level policies on `salary_entries` allow select, insert, update, and delete only where `user_id` equals `auth.uid()`.

- **Salary.** A paycheque with the work period (from and to dates), optional hours and a note. The ledger files it on the to date.
- **Tips.** Cash tips with the same from and to dates, and a note.
- **Hours.** Log hours once a week. The week can start on any day; Monday is the default. A week counts toward the month that holds its fourth day. The Hours page lists those weeks and totals them. Weeks are stored in `daily_hours`, one row per week on the first day of that week.
- **Spending.** A named purchase with amount, category, date, and whether it was paid in cash or by card.
- **Subscriptions.** A name, amount, first charge date and a weekly, monthly or yearly cycle. Each charge appears in the ledger on its date. A cancelled subscription keeps its past charges and stops future ones.
- **Statement.** For the selected month: salary, tips, cash spent, card spent, subscriptions, and what you kept, plus a six-month strip of what you kept.
- **Cash in your pocket.** All tips to date minus everything paid in cash.
- **Ledger.** Every entry for the month with a running balance. Filter by money in or money out, and tap a line to edit or delete it.
- **Preferences.** Currency (CAD or USD), which day the work week starts on, and day or night paper, saved in the browser.

The hosted database has `salary_entries` but not the `expenses` table from `supabase/migrations/20260712170000_create_expenses_table.sql`. Until that migration is applied, expenses and subscriptions are stored as `salary_entries` rows whose `description` starts with `__EXPENSE__:` or `__SUBSCRIPTION__:`. Expenses switch to the `expenses` table automatically once it exists. `salary_entries` is in the Supabase Realtime publication, and the open ledger subscribes to its changes.

## Local setup

Node.js and npm.

```sh
git clone https://github.com/ayushp2563/salary-tracker.git
cd salary-tracker
npm install
npm run dev
```

Vite serves the app at [http://localhost:8080](http://localhost:8080). The client uses the Supabase URL and publishable key already set in `src/integrations/supabase/client.ts`, so the dev server talks to that hosted PostgreSQL database. Sign up in the browser to create a user.
