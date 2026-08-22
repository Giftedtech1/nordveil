import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { UserWithAccount } from "@/types/database";

export function useAdminUsers() {
  const [users, setUsers] = useState<UserWithAccount[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("*, demo_accounts(*)")
      .order("created_at", { ascending: false });
    setUsers((data as UserWithAccount[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const channel = supabase
      .channel("admin-users")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "demo_accounts" }, () => load())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  return { users, loading, refresh: load };
}
