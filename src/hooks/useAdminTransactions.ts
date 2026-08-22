import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { DemoTransaction } from "@/types/database";

export interface AdminTransactionRow extends DemoTransaction {
  demo_accounts: {
    iban: string;
    account_name: string;
    user_id: string;
    profiles: { full_name: string; email: string } | null;
  } | null;
}

export function useAdminTransactions() {
  const [transactions, setTransactions] = useState<AdminTransactionRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("demo_transactions")
      .select("*, demo_accounts(iban, account_name, user_id, profiles(full_name, email))")
      .order("transaction_date", { ascending: false })
      .limit(500);
    setTransactions((data as AdminTransactionRow[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const channel = supabase
      .channel("admin-transactions")
      .on("postgres_changes", { event: "*", schema: "public", table: "demo_transactions" }, () => load())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  return { transactions, loading, refresh: load };
}
