import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { ShieldAlert, RotateCcw } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { supabase } from "@/lib/supabase";
import { logAudit } from "@/lib/audit";
import { useAuth } from "@/contexts/AuthContext";
import { DEFAULT_WITHDRAWAL_ERROR_MESSAGE, getWithdrawalErrorMessage } from "@/lib/utils";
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
  const [enabled, setEnabled] = useState(true);
  const [message, setMessage] = useState(DEFAULT_WITHDRAWAL_ERROR_MESSAGE);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && account) {
      const current = getWithdrawalErrorMessage(account);
      setEnabled(Boolean(current));
      setMessage(current ?? DEFAULT_WITHDRAWAL_ERROR_MESSAGE);
      setError(null);
    }
  }, [open, account]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!account) return;

    const nextValue = enabled ? message.trim() : "";
    if (enabled && !nextValue) {
      return setError("Enter an error message or turn off the withdrawal block.");
    }

    setSubmitting(true);
    setError(null);

    const { error: updateErr } = await supabase
      .from("demo_accounts")
      .update({ withdrawal_error_message: nextValue })
      .eq("id", account.id);

    setSubmitting(false);
    if (updateErr) return setError(updateErr.message);

    await logAudit(adminProfile, {
      action: "withdrawal_message_update",
      target_table: "demo_accounts",
      target_id: account.id,
      target_label: account.account_name,
      previous_value: { withdrawal_error_message: account.withdrawal_error_message ?? null },
      new_value: { withdrawal_error_message: nextValue || null },
    });

    toast.success(enabled ? "Withdrawal error message updated." : "Withdrawals enabled for this account.");
    onSuccess();
    onClose();
  }

  if (!account) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Withdrawal error message"
      description={`${account.account_name} · ${account.iban}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="mt-0.5 size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <div>
            <p className="text-sm font-medium text-slate-800">Show pop-up error on withdrawal</p>
            <p className="text-xs text-slate-500">
              When enabled, attempting a withdrawal on this account will block the transaction and display this message.
            </p>
          </div>
        </label>

        {enabled && (
          <div className="space-y-2">
            <Textarea
              label="Error message shown to customer"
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
            <ShieldAlert className="size-4" /> Save message
          </Button>
        </div>
      </form>
    </Modal>
  );
}
