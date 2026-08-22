import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/database";

export async function logAudit(
  admin: Profile | null,
  entry: {
    action: string;
    target_table: string;
    target_id?: string | null;
    target_label?: string | null;
    previous_value?: unknown;
    new_value?: unknown;
  },
) {
  await supabase.from("audit_logs").insert({
    admin_id: admin?.id ?? null,
    admin_name: admin?.full_name ?? null,
    ...entry,
  });
}
