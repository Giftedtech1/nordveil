// One-time seed script for the Nordveil demo banking simulation.
//
// Creates a handful of fictional demo users (one admin, a few customers)
// with demo accounts, sample transactions, and notifications so the app
// has something to show immediately after setup.
//
// Usage:
//   1. Copy .env.example to .env and fill in SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
//      (the service role key is only ever used here, server-side — never in the app).
//   2. Run: node scripts/seed.mjs
//
// Safe to re-run: it skips users that already exist.

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  try {
    const envPath = path.resolve(__dirname, "../.env");
    const content = readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // .env not present — rely on real environment variables
  }
}

loadEnv();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. See .env.example.");
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_PASSWORD = "Demo1234!";

const USERS = [
  { email: "admin@nordveil.demo", full_name: "Ingrid Solberg", role: "admin" },
  { email: "amara.voss@nordveil.demo", full_name: "Amara Voss", role: "customer", balance: 4230.55 },
  { email: "lucas.dubois@nordveil.demo", full_name: "Lucas Dubois", role: "customer", balance: 1180.2 },
  { email: "elin.karlsson@nordveil.demo", full_name: "Elin Karlsson", role: "customer", balance: 9875.0 },
];

function randomIban() {
  const d = () => Math.floor(Math.random() * 10);
  const block = () => Array.from({ length: 4 }, d).join("");
  return `DE${Array.from({ length: 2 }, d).join("")} ${block()} ${block()} ${block()} ${block()} ${block()}`;
}

function daysAgo(n) {
  const dt = new Date();
  dt.setDate(dt.getDate() - n);
  return dt.toISOString();
}

const SAMPLE_TX = [
  { type: "deposit", amount: 2500, description: "Salary — Aurora Logistics BV", category: "income", days: 27 },
  { type: "payment", amount: -84.9, description: "Lindqvist Grocers", category: "groceries", days: 25 },
  { type: "payment", amount: -12.5, description: "Metro Transit Pass", category: "transport", days: 24 },
  { type: "withdrawal", amount: -200, description: "ATM Withdrawal — Central Square", category: "cash", days: 20 },
  { type: "transfer", amount: -450, description: "Rent share to flatmate", counterparty: "J. Almeida", days: 18 },
  { type: "payment", amount: -39.99, description: "Nordic Streaming Co.", category: "subscriptions", days: 15 },
  { type: "refund", amount: 22.3, description: "Refund — Fenwick & Yew", category: "shopping", days: 12 },
  { type: "payment", amount: -63.1, description: "Havenwell Utilities", category: "bills", status: "pending", days: 3 },
  { type: "payment", amount: -145.0, description: "Skyline Electronics", category: "shopping", status: "failed", days: 2 },
  { type: "deposit", amount: 150, description: "Marketplace sale payout", category: "income", days: 1 },
];

async function ensureUser(spec) {
  const { data: existing } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const found = existing?.users.find((u) => u.email === spec.email);
  if (found) {
    console.log(`- ${spec.email} already exists, skipping create`);
    return found;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email: spec.email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: spec.full_name, role: spec.role },
  });

  if (error) throw error;
  console.log(`+ created ${spec.email}`);
  return data.user;
}

async function run() {
  for (const spec of USERS) {
    const user = await ensureUser(spec);

    await admin.from("profiles").update({ full_name: spec.full_name, role: spec.role }).eq("id", user.id);

    if (spec.role !== "customer") continue;

    const { data: existingAccount } = await admin
      .from("demo_accounts")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    let accountId = existingAccount?.id;

    if (!accountId) {
      const { data: account, error: accErr } = await admin
        .from("demo_accounts")
        .insert({
          user_id: user.id,
          iban: randomIban(),
          account_name: "Demo Current Account",
          currency: "USD",
          balance: spec.balance,
          available_balance: spec.balance,
        })
        .select()
        .single();
      if (accErr) throw accErr;
      accountId = account.id;
      console.log(`  account created ${account.iban}`);
    }

    const { count } = await admin
      .from("demo_transactions")
      .select("id", { count: "exact", head: true })
      .eq("account_id", accountId);

    if (!count) {
      const rows = SAMPLE_TX.map((tx) => ({
        account_id: accountId,
        type: tx.type,
        status: tx.status ?? "completed",
        amount: tx.amount,
        description: tx.description,
        counterparty: tx.counterparty ?? null,
        category: tx.category ?? null,
        transaction_date: daysAgo(tx.days),
      }));
      const { error: txErr } = await admin.from("demo_transactions").insert(rows);
      if (txErr) throw txErr;
      console.log(`  seeded ${rows.length} transactions`);

      await admin.from("notifications").insert({
        user_id: user.id,
        title: "Welcome to Nordveil",
        message: "This is a demo banking simulation. All data is fictional.",
        type: "info",
      });
    }
  }

  console.log("\nDone. Demo password for all seeded accounts:", DEMO_PASSWORD);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
