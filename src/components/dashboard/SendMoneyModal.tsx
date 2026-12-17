import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Send } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { TransactionBlockedModal } from "@/components/dashboard/TransactionBlockedModal";
import { supabase } from "@/lib/supabase";
import { formatCurrency, getTransferErrorMessage } from "@/lib/utils";
import type { DemoAccount } from "@/types/database";

export function SendMoneyModal({
  open,
  onClose,
  account,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  account: DemoAccount;
  onSuccess: () => void;
}) {
  const [recipient, setRecipient] = useState("");
  const [iban, setIban] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transferPopupError, setTransferPopupError] = useState<string | null>(null);

  function reset() {
    setRecipient("");
    setIban("");
    setAmount("");
    setNote("");
    setError(null);
    setTransferPopupError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!recipient.trim()) return setError("Enter a recipient name.");
    if (!value || value <= 0) return setError("Enter an amount greater than 0.");

    const blockedMessage = getTransferErrorMessage(account);
    if (blockedMessage) {
      setError(null);
      setTransferPopupError(blockedMessage);
      return;
    }

    if (value > account.available_balance) return setError("Amount exceeds your available balance.");

    setSubmitting(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc("simulate_transaction", {
      p_account_id: account.id,
      p_type: "transfer",
      p_amount: -value,
      p_description: note.trim() || `Transfer to ${recipient.trim()}`,
      p_counterparty: iban.trim() ? `${recipient.trim()} · ${iban.trim()}` : recipient.trim(),
      p_category: "transfer",
    });
    setSubmitting(false);

    if (rpcError) {
      setTransferPopupError(rpcError.message);
      return;
    }

    toast.success(`Transfer of ${formatCurrency(value)} sent.`);
    reset();
    onSuccess();
    onClose();
  }

  if (transferPopupError) {
    return (
      <TransactionBlockedModal
        open={open}
        title="Transfer failed"
        message={transferPopupError}
        onBack={() => setTransferPopupError(null)}
        onClose={() => {
          reset();
          onClose();
        }}
      />
    );
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Send money"
      description="Transfer money to another account."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Recipient name" required placeholder="e.g. J. Almeida" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
        <Input label="Recipient IBAN" placeholder="DE12 3456 7890 1234 5600" value={iban} onChange={(e) => setIban(e.target.value)} />
        <Input
          label="Amount (USD)"
          type="number"
          min="0.01"
          step="0.01"
          required
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Textarea label="Note" placeholder="What's this for?" value={note} onChange={(e) => setNote(e.target.value)} />

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:w-auto" loading={submitting}>
            <Send className="size-4" /> Send transfer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
