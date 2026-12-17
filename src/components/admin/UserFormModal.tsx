import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { UserPlus, Save } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { supabase } from "@/lib/supabase";
import { logAudit } from "@/lib/audit";
import { useAuth } from "@/contexts/AuthContext";
import type { Profile, Role } from "@/types/database";

interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user?: Profile | null;
}

export function UserFormModal({ open, onClose, onSuccess, user }: UserFormModalProps) {
  const isEdit = Boolean(user);
  const { profile: adminProfile } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("customer");
  const [initialBalance, setInitialBalance] = useState("1000");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFullName(user?.full_name ?? "");
      setEmail(user?.email ?? "");
      setPassword("");
      setRole(user?.role ?? "customer");
      setInitialBalance("1000");
      setError(null);
    }
  }, [open, user]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    if (isEdit && user) {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName.trim(), role })
        .eq("id", user.id);
      setSubmitting(false);
      if (error) return setError(error.message);
      await logAudit(adminProfile, {
        action: "user_update",
        target_table: "profiles",
        target_id: user.id,
        target_label: fullName.trim(),
        previous_value: { full_name: user.full_name, role: user.role },
        new_value: { full_name: fullName.trim(), role },
      });
      toast.success("User updated.");
      onSuccess();
      onClose();
      return;
    }

    if (!email.trim() || !password || !fullName.trim()) {
      setSubmitting(false);
      return setError("Fill in name, email, and password.");
    }
    if (password.length < 8) {
      setSubmitting(false);
      return setError("Password must be at least 8 characters.");
    }

    const { data, error } = await supabase.functions.invoke("admin-create-user", {
      body: {
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        role,
        initial_balance: Number(initialBalance) || 0,
      },
    });
    setSubmitting(false);

    if (error || data?.error) {
      setError(data?.error ?? error?.message ?? "Could not create user.");
      return;
    }

    toast.success("User created.");
    onSuccess();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit user" : "Create user"}
      description={isEdit ? "Update this user's profile." : "Creates a new login and account."}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <Input
          label="Email"
          type="email"
          required
          disabled={isEdit}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          hint={isEdit ? "Email cannot be changed here." : undefined}
        />
        {!isEdit && (
          <Input
            label="Temporary password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="At least 8 characters. Share this with the user."
          />
        )}
        <Select label="Role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          <option value="customer">Customer</option>
          <option value="admin">Admin</option>
        </Select>
        {!isEdit && role === "customer" && (
          <Input
            label="Initial balance (USD)"
            type="number"
            step="0.01"
            value={initialBalance}
            onChange={(e) => setInitialBalance(e.target.value)}
          />
        )}

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:w-auto" loading={submitting}>
            {isEdit ? <Save className="size-4" /> : <UserPlus className="size-4" />}
            {isEdit ? "Save changes" : "Create user"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
