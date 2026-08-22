import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { DemoAccount } from "@/types/database";

export function useAccount(userId: string | undefined) {
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data } = await supabase.from("demo_accounts").select("*").eq("user_id", userId).maybeSingle();
    setAccount(data as DemoAccount | null);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`account-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "demo_accounts", filter: `user_id=eq.${userId}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            setAccount(null);
          } else {
            setAccount(payload.new as DemoAccount);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return { account, loading, refresh: load };
}
