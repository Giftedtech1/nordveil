import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { ShieldAlert, RotateCcw } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { supabase } from "@/lib/supabase";
import { logAudit } from "@/lib/audit";
import { useAuth } from "@/contexts/AuthContext";
import {
  DEFAULT_TRANSFER_ERROR_MESSAGE,
  DEFAULT_WITHDRAWAL_ERROR_MESSAGE,
  getWithdrawalErrorMessage,
} from "@/lib/utils";
import type { DemoAccount } from "@/types/database";

export function WithdrawalMessageModal({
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
  const { profile: adminProfile } = useAuth();
  const [blockWithdrawals, setBlockWithdrawals] = useState(true);
  const [blockTransfers, setBlockTransfers] = useState(false);
  const [message, setMessage] = useState(DEFAULT_WITHDRAWAL_ERROR_MESSAGE);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && account) {
      const current = getWithdrawalErrorMessage(account);
      const transfersBlocked = Boolean(account.block_transfers);
      setBlockWithdrawals(Boolean(current));
      setBlockTransfers(transfersBlocked);
      setMessage(
        current ?? (transfersBlocked ? DEFAULT_TRANSFER_ERROR_MESSAGE : DEFAULT_WITHDRAWAL_ERROR_MESSAGE),
      );
      setError(null);
    }
  }, [open, account]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!account) return;

    const anyBlocked = blockWithdrawals || blockTransfers;
    const trimmed = message.trim();
    if (anyBlocked && !trimmed) {
      return setError("Enter an error message or turn off the restriction switches.");
    }

    const nextMessage = blockWithdrawals ? trimmed : blockTransfers ? trimmed : "";

    setSubmitting(true);
    setError(null);

    const { error: updateErr } = await supabase
      .from("demo_accounts")
      .update({
        withdrawal_error_message: nextMessage,
        block_transfers: blockTransfers,
      })
      .eq("id", account.id);

    setSubmitting(false);
    if (updateErr) return setError(updateErr.message);

    await logAudit(adminProfile, {
      action: "withdrawal_message_update",
      target_table: "demo_accounts",
      target_id: account.id,
      target_label: account.account_name,
      previous_value: {
        withdrawal_error_message: account.withdrawal_error_message ?? null,
        block_transfers: Boolean(account.block_transfers),
      },
      new_value: {
        withdrawal_error_message: nextMessage || null,
        block_transfers: blockTransfers,
      },
    });

    toast.success("Account restrictions updated.");
    onSuccess();
    onClose();
  }

  if (!account) return null;

  const anyBlocked = blockWithdrawals || blockTransfers;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Account restrictions"
      description={`${account.account_name} · ${account.iban}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between gap-4 p-3.5">
            <div>
              <p className="text-sm font-medium text-slate-800">Block withdrawals</p>
              <p className="text-xs text-slate-500">Show pop-up error when the customer attempts a withdrawal.</p>
            </div>
            <Switch
              checked={blockWithdrawals}
              onChange={() => setBlockWithdrawals((v) => !v)}
              label="Block withdrawals"
            />
          </div>

          <div className="flex items-center justify-between gap-4 p-3.5">
            <div>
              <p className="text-sm font-medium text-slate-800">Block transfers</p>
              <p className="text-xs text-slate-500">Show pop-up error when the customer attempts to send money or transfer.</p>
            </div>
            <Switch
              checked={blockTransfers}
              onChange={() => setBlockTransfers((v) => !v)}
              label="Block transfers"
            />
          </div>
        </div>

        {anyBlocked && (
          <div className="space-y-2">
            <Textarea
              label="Pop-up error message shown to customer"
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={DEFAULT_WITHDRAWAL_ERROR_MESSAGE}
            />
            <button
              type="button"
              onClick={() => setMessage(DEFAULT_WITHDRAWAL_ERROR_MESSAGE)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:underline"
            >
              <RotateCcw className="size-3" /> Reset to default message
            </button>
          </div>
        )}

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:w-auto" loading={submitting}>
            <ShieldAlert className="size-4" /> Save restrictions
          </Button>
        </div>
      </form>
    </Modal>
  );
}
