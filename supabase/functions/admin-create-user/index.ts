// Supabase Edge Function: admin-create-user
//
// Creates a new DEMO user (auth user + profile + demo account) on behalf of
// an admin. Uses the service role key server-side only — never exposed to
// the browser bundle. The caller's JWT is verified and must belong to a
// profile with role = 'admin' before anything is created.
//
// Deploy with: supabase functions deploy admin-create-user

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function randomIban(): string {
  const digits = () => Math.floor(Math.random() * 10);
  const block = () => Array.from({ length: 4 }, digits).join("");
  return `DE${Array.from({ length: 2 }, digits).join("")} ${block()} ${block()} ${block()} ${block()} ${block()}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace("Bearer ", "");

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: callerProfile } = await admin
      .from("profiles")
      .select("role, full_name")
      .eq("id", userData.user.id)
      .single();

    if (callerProfile?.role !== "admin") {
      return new Response(JSON.stringify({ error: "Admin only" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { email, password, full_name, role, initial_balance } = body as {
      email: string;
      password: string;
      full_name: string;
      role: "admin" | "customer";
      initial_balance?: number;
    };

    if (!email || !password || !full_name) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role: role ?? "customer" },
    });

    if (createErr || !created.user) {
      return new Response(JSON.stringify({ error: createErr?.message ?? "Could not create user" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // The on_auth_user_created trigger inserts the profile row automatically.
    await admin
      .from("profiles")
      .update({ full_name, role: role ?? "customer" })
      .eq("id", created.user.id);

    let account = null;
    if ((role ?? "customer") === "customer") {
      const { data: acc } = await admin
        .from("demo_accounts")
        .insert({
          user_id: created.user.id,
          iban: randomIban(),
          currency: "USD",
          balance: initial_balance ?? 1000,
          available_balance: initial_balance ?? 1000,
        })
        .select()
        .single();
      account = acc;
    }

    await admin.from("audit_logs").insert({
      admin_id: userData.user.id,
      admin_name: callerProfile?.full_name ?? null,
      action: "user_create",
      target_table: "profiles",
      target_id: created.user.id,
      target_label: full_name,
      previous_value: null,
      new_value: { email, full_name, role: role ?? "customer" },
    });

    return new Response(JSON.stringify({ user: created.user, account }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
