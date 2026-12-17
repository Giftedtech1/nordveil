import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Landmark } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { supabase } from "@/lib/supabase";
import { formatCurrency } from "@/lib/utils";
import type { DemoAccount } from "@/types/database";

export function BalanceEditModal({
  open,
  onClose,
  account,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  account: DemoAccount | null;
  onSuccess: () => void;
}) {
  const [balance, setBalance] = useState("");
  const [available, setAvailable] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && account) {
      setBalance(String(account.balance));
      setAvailable(String(account.available_balance));
      setError(null);
    }
  }, [open, account]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!account) return;
    setSubmitting(true);
    setError(null);

    const { error } = await supabase.rpc("admin_update_balance", {
      p_account_id: account.id,
      p_new_balance: Number(balance),
      p_new_available: Number(available),
    });
    setSubmitting(false);

    if (error) return setError(error.message);
    toast.success("Balance updated — audit entry recorded.");
    onSuccess();
    onClose();
  }

  if (!account) return null;

  return (
    <Modal open={open} onClose={onClose} title="Adjust balance" description={`${account.account_name} · ${account.iban}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
          Current: <span className="font-semibold text-slate-700">{formatCurrency(account.balance, account.currency)}</span> balance /{" "}
          <span className="font-semibold text-slate-700">{formatCurrency(account.available_balance, account.currency)}</span> available
        </div>
        <Input label="New balance (USD)" type="number" step="0.01" required value={balance} onChange={(e) => setBalance(e.target.value)} />
        <Input
          label="New available balance (USD)"
          type="number"
          step="0.01"
          required
          value={available}
          onChange={(e) => setAvailable(e.target.value)}
        />

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <p className="text-xs text-slate-400">
          This creates an audit log entry recording the previous balance, new balance, timestamp, and your admin account.
        </p>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:w-auto" loading={submitting}>
            <Landmark className="size-4" /> Update balance
          </Button>
        </div>
      </form>
    </Modal>
  );
}
