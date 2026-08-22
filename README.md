# Nordveil — Demo Banking Simulation

> **DEMO / SIMULATION — NOT A REAL BANK.**
> Nordveil is a fictional prototype built to demonstrate a modern European-style
> banking dashboard. No real money, accounts, customers, or payments are ever
> involved. All names, IBANs, and balances are invented for this demo.

A full-stack banking-style web app: customer dashboard, admin control panel,
simulated transactions, balances, and an audit trail — built with React,
Tailwind CSS, and Supabase.

## Stack

- **React 19 + Vite + TypeScript**
- **Tailwind CSS v4**
- **Supabase** — Postgres database, Auth, Row Level Security, Realtime, Edge Functions
- React Router, Recharts, lucide-react, react-hot-toast

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. Open the **SQL Editor** and run the contents of [`supabase/schema.sql`](supabase/schema.sql).
   This creates all tables, RLS policies, and helper functions/RPCs.
3. (Optional but recommended) Deploy the admin-create-user edge function so the
   in-app "Create demo user" button works:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase functions deploy admin-create-user
   ```
   Without this, everything else works — you just won't be able to create new
   demo users from the Admin → Users screen (the seed script below still works).

## 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from
**Project Settings → API**, and `SUPABASE_SERVICE_ROLE_KEY` (used only by the
local seed script, never bundled into the app).

## 3. Install dependencies and seed demo data

```bash
npm install
npm run seed
```

This creates one admin and three fictional customers, each with a demo
account, IBAN, and sample transaction history. Password for every seeded
account: **`Demo1234!`**

| Role     | Email                        |
| -------- | ----------------------------- |
| Admin    | admin@nordveil.demo           |
| Customer | amara.voss@nordveil.demo      |
| Customer | lucas.dubois@nordveil.demo    |
| Customer | elin.karlsson@nordveil.demo   |

## 4. Run the app

```bash
npm run dev
```

Open the printed local URL and sign in with one of the demo accounts above,
or use the "Quick demo access" shortcuts on the login screen.

## What's inside

- **Customer dashboard** — simulated balance, IBAN, income/expense summary,
  spending chart, recent transactions, "Send money" / "Add transaction"
  actions that only ever touch the demo database.
- **Admin dashboard** — manage demo users, adjust simulated balances (with a
  full audit trail of previous → new balance), create/edit/delete simulated
  transactions, and browse a global audit log.
- **Realtime** — admin changes (balance edits, new transactions, notifications)
  propagate to the customer dashboard live via Supabase Realtime, no refresh
  needed.
- **Row Level Security** — customers can only ever see their own account,
  transactions, and notifications; admins can see and manage everything.
  Balance changes always go through a `SECURITY DEFINER` RPC so a customer can
  never write an arbitrary balance directly.

## Project structure

```
src/
  components/     reusable UI, layout, dashboard, and admin components
  contexts/       AuthContext (Supabase session + profile)
  hooks/          data-fetching + realtime hooks
  pages/          route-level pages (customer/, admin/)
  routes/         ProtectedRoute (auth + role gating)
  lib/            supabase client, formatting utilities
  types/          database row types
supabase/
  schema.sql              tables, RLS policies, RPCs, realtime publication
  functions/admin-create-user/   edge function for admin-provisioned users
scripts/
  seed.mjs        one-time script to create demo users + sample data
```

## Safety notes

This project is intentionally **not** connected to any real bank, payment
processor, or financial data source. It does not use any real institution's
branding, name, or proprietary UI. All transaction data is fictional and
lives entirely inside your own Supabase project's demo tables.
