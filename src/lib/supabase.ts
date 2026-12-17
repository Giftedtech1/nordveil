import { createClient } from "@supabase/supabase-js";

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const url = rawUrl?.trim().replace(/^["']|["']$/g, "");
const anonKey = rawAnonKey?.trim().replace(/^["']|["']$/g, "");

export const isSupabaseConfigured = Boolean(
  url && anonKey && !url.includes("your-project-ref") && /^https?:\/\//i.test(url),
);

export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  anonKey || "placeholder-anon-key",
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  },
);
