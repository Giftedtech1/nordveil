import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { DemoTransaction } from "@/types/database";

export function useTransactions(accountId: string | undefined) {
  const [transactions, setTransactions] = useState<DemoTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accountId) return;
    setLoading(true);
    const { data } = await supabase
      .from("demo_transactions")
      .select("*")
      .eq("account_id", accountId)
      .order("transaction_date", { ascending: false });
    setTransactions((data as DemoTransaction[]) ?? []);
    setLoading(false);
  }, [accountId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!accountId) return;
    const channel = supabase
      .channel(`transactions-${accountId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "demo_transactions", filter: `account_id=eq.${accountId}` },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [accountId, load]);

  return { transactions, loading, refresh: load };
}
