import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Save, Plus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { supabase } from "@/lib/supabase";
import { formatDateInput } from "@/lib/utils";
import { logAudit } from "@/lib/audit";
import { useAuth } from "@/contexts/AuthContext";
import type { DemoTransaction, TransactionStatus, TransactionType } from "@/types/database";

export interface AccountOption {
  accountId: string;
  label: string;
}

interface TransactionFormModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  accounts: AccountOption[];
  transaction?: DemoTransaction | null;
  defaultAccountId?: string;
}

export function TransactionFormModal({
  open,
  onClose,
  onSuccess,
  accounts,
  transaction,
  defaultAccountId,
}: TransactionFormModalProps) {
  const isEdit = Boolean(transaction);
  const { profile } = useAuth();

  const [accountId, setAccountId] = useState("");
  const [type, setType] = useState<TransactionType>("payment");
  const [status, setStatus] = useState<TransactionStatus>("completed");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(formatDateInput(new Date().toISOString()));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (transaction) {
      setAccountId(transaction.account_id);
      setType(transaction.type);
      setStatus(transaction.status);
      setAmount(String(transaction.amount));
      setDescription(transaction.description);
      setCounterparty(transaction.counterparty ?? "");
      setCategory(transaction.category ?? "");
      setDate(formatDateInput(transaction.transaction_date));
    } else {
      setAccountId(defaultAccountId ?? accounts[0]?.accountId ?? "");
      setType("payment");
      setStatus("completed");
      setAmount("");
      setDescription("");
      setCounterparty("");
      setCategory("");
      setDate(formatDateInput(new Date().toISOString()));
    }
    setError(null);
  }, [open, transaction, accounts, defaultAccountId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!accountId) return setError("Select an account.");
    const value = Number(amount);
    if (!value) return setError("Enter a non-zero amount (use a negative value for money out).");
    if (!description.trim()) return setError("Add a description.");

    setSubmitting(true);
    setError(null);

    const payload = {
      account_id: accountId,
      type,
      status,
      amount: value,
      description: description.trim(),
      counterparty: counterparty.trim() || null,
      category: category.trim() || null,
      transaction_date: new Date(date).toISOString(),
    };

    if (isEdit && transaction) {
      const { error } = await supabase.from("demo_transactions").update(payload).eq("id", transaction.id);
      if (error) {
        setSubmitting(false);
        return setError(error.message);
      }
      await logAudit(profile, {
        action: "transaction_update",
        target_table: "demo_transactions",
        target_id: transaction.id,
        target_label: payload.description,
        previous_value: transaction,
        new_value: payload,
      });
    } else {
      const { data, error } = await supabase.from("demo_transactions").insert(payload).select().single();
      if (error) {
        setSubmitting(false);
        return setError(error.message);
      }
      await logAudit(profile, {
        action: "transaction_create",
        target_table: "demo_transactions",
        target_id: data.id,
        target_label: payload.description,
        previous_value: null,
        new_value: payload,
      });
    }

    setSubmitting(false);
    toast.success(isEdit ? "Transaction updated." : "Transaction created.");
    onSuccess();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit transaction" : "Add transaction"}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Account"
          required
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
          disabled={isEdit}
        >
          {accounts.length === 0 && <option value="">No accounts available</option>}
          {accounts.map((a) => (
            <option key={a.accountId} value={a.accountId}>
              {a.label}
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select label="Type" value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
            <option value="deposit">Deposit</option>
            <option value="withdrawal">Withdrawal</option>
            <option value="transfer">Transfer</option>
            <option value="payment">Payment</option>
            <option value="refund">Refund</option>
          </Select>
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as TransactionStatus)}>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </Select>
          <Input
            label="Amount (USD)"
            type="number"
            step="0.01"
            required
            placeholder="-50.00 or 100.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            hint="Negative = money out"
          />
        </div>

        <Input label="Description" required value={description} onChange={(e) => setDescription(e.target.value)} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Counterparty (optional)" value={counterparty} onChange={(e) => setCounterparty(e.target.value)} />
          <Input label="Category (optional)" value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>

        <Input label="Transaction date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:w-auto" loading={submitting}>
            {isEdit ? <Save className="size-4" /> : <Plus className="size-4" />}
            {isEdit ? "Save changes" : "Create transaction"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
