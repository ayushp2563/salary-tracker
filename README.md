# Salary Tracker

Earnings and expenses dashboard built with React, Supabase and PostgreSQL (Vite, TypeScript, Tailwind CSS). I planned the work and had an AI coding agent implement it across six pull requests; I reviewed and tested every change, including the expenses-table migration with row-level security.

Personal salary, tips, expenses and budget tracker. Paycheques and tips are income. Each expense is tagged as paid from tips or from bank income, and the dashboard shows what is left in each pool.

Live demo: https://salarytracker.vercel.app/

**Ayush Prajapati** · [prajapatiayush.in](https://prajapatiayush.in) · [github.com/ayushp2563](https://github.com/ayushp2563)

## What it does

Signed-in users read and write their own rows in PostgreSQL through Supabase Auth. Row-level policies on `salary_entries`, `expenses`, and `daily_hours` allow select, insert, update, and delete only where `user_id` equals `auth.uid()`.

- **Income.** Log a pay period (start and end date, hours, extra hours, base salary, tips, currency, and description) or record tips on their own. Both are rows in `public.salary_entries`.
- **Expenses.** Log a named expense with amount, category, date, notes, and a payment source of `tips` or `bank`. Search by name and filter by source or category. The expenses migration adds check constraints (`amount >= 0`, and `payment_source` limited to `tips` or `bank`), indexes on `user_id`, `name`, and `expense_date`, and the owner-only policies above. See `supabase/migrations/20260712170000_create_expenses_table.sql`.
- **Budget view.** Money pools subtract tips-tagged spending from tips income and bank-tagged spending from base salary, then show net income minus all tracked spending.
- **Hours.** Log daily hours, one row per user per date. A weekly work-hour cap uses profile settings for region (Canada or the United States), student status (domestic or international), and a cap of 20, 24, 30, or 40 hours. The Hours page can also send net pay, employment type, and a date range to the `calculate-hours` Supabase edge function and display the text it returns.
- **Search and charts.** Search salary entries by date range and description. Insights charts, drawn with Recharts, show weekly income, tips versus base salary, and spending by category.
- **Settings.** Preferred currency (CAD or USD), region, student status, weekly hour cap, and theme.

`salary_entries` and `expenses` are added to the Supabase Realtime publication, and the open dashboard subscribes to those changes.

## Local setup

Node.js and npm.

```sh
git clone https://github.com/ayushp2563/salary-tracker.git
cd salary-tracker
npm install
npm run dev
```

Vite serves the app at [http://localhost:8080](http://localhost:8080). The client uses the Supabase URL and publishable key already set in `src/integrations/supabase/client.ts`, so the dev server talks to that hosted PostgreSQL database. Sign up in the browser to create a user. The `calculate-hours` edge function runs on Supabase; `npm run dev` does not start it.
