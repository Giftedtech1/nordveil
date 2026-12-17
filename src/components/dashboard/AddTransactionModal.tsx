import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Plus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { TransactionBlockedModal } from "@/components/dashboard/TransactionBlockedModal";
import { supabase } from "@/lib/supabase";
import { getTransferErrorMessage, getWithdrawalErrorMessage } from "@/lib/utils";
import type { DemoAccount, TransactionType } from "@/types/database";

const TYPE_OPTIONS: { value: TransactionType; label: string; direction: "in" | "out" }[] = [
  { value: "deposit", label: "Deposit", direction: "in" },
  { value: "withdrawal", label: "Withdrawal", direction: "out" },
  { value: "payment", label: "Payment", direction: "out" },
  { value: "transfer", label: "Transfer", direction: "out" },
  { value: "refund", label: "Refund", direction: "in" },
];

export function AddTransactionModal({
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
  const [type, setType] = useState<TransactionType>("payment");
  const [routingNumber, setRoutingNumber] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockedPopup, setBlockedPopup] = useState<{ title: string; message: string } | null>(null);

  function reset() {
    setType("payment");
    setRoutingNumber("");
    setAccountNumber("");
    setAmount("");
    setDescription("");
    setCategory("");
    setError(null);
    setBlockedPopup(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0) return setError("Enter an amount greater than 0.");
    if (type === "transfer") {
      if (!routingNumber.trim()) return setError("Enter a routing number.");
      if (!accountNumber.trim()) return setError("Enter an account number.");
    }
    if (!description.trim()) return setError("Add a short description.");

    if (type === "withdrawal") {
      const blockedMessage = getWithdrawalErrorMessage(account);
      if (blockedMessage) {
        setError(null);
        setBlockedPopup({ title: "Withdrawal failed", message: blockedMessage });
        return;
      }
    }

    if (type === "transfer") {
      const blockedMessage = getTransferErrorMessage(account);
      if (blockedMessage) {
        setError(null);
        setBlockedPopup({ title: "Transfer failed", message: blockedMessage });
        return;
      }
    }

    const direction = TYPE_OPTIONS.find((t) => t.value === type)?.direction ?? "out";
    const signedAmount = direction === "in" ? value : -value;

    if (direction === "out" && value > account.available_balance) {
      return setError("Amount exceeds your available balance.");
    }

    setSubmitting(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc("simulate_transaction", {
      p_account_id: account.id,
      p_type: type,
      p_amount: signedAmount,
      p_description: description.trim(),
      p_counterparty: type === "transfer" ? `Routing ${routingNumber.trim()} · Acct ${accountNumber.trim()}` : null,
      p_category: category.trim() || null,
    });
    setSubmitting(false);

    if (rpcError) {
      if (type === "withdrawal" || type === "transfer") {
        setBlockedPopup({
          title: type === "withdrawal" ? "Withdrawal failed" : "Transfer failed",
          message: rpcError.message,
        });
        return;
      }
      setError(rpcError.message);
      return;
    }

    toast.success("Transaction added.");
    reset();
    onSuccess();
    onClose();
  }

  if (blockedPopup) {
    return (
      <TransactionBlockedModal
        open={open}
        title={blockedPopup.title}
        message={blockedPopup.message}
        onBack={() => setBlockedPopup(null)}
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
      title="Add transaction"
      description="Record a deposit, withdrawal, payment, or refund."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select label="Type" value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
          {TYPE_OPTIONS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label} ({t.direction === "in" ? "money in" : "money out"})
            </option>
          ))}
        </Select>
        {type === "transfer" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Routing number"
              required
              inputMode="numeric"
              placeholder="021000021"
              value={routingNumber}
              onChange={(e) => setRoutingNumber(e.target.value)}
            />
            <Input
              label="Account number"
              required
              inputMode="numeric"
              placeholder="123456789012"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
            />
          </div>
        )}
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
        <Input label="Description" required placeholder="e.g. Grocery shopping" value={description} onChange={(e) => setDescription(e.target.value)} />
        <Input label="Category (optional)" placeholder="e.g. groceries, bills, income" value={category} onChange={(e) => setCategory(e.target.value)} />

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="secondary" className="w-full sm:w-auto" loading={submitting}>
            <Plus className="size-4" /> Add transaction
          </Button>
        </div>
      </form>
    </Modal>
  );
}
