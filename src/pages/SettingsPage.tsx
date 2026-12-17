import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { KeyRound, BellRing } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { customerNav, adminNav } from "@/components/layout/navConfig";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";

const PREFS_KEY = "nordveil-notification-prefs";

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { transactions: true, security: true, product: false };
    return JSON.parse(raw);
  } catch {
    return { transactions: true, security: true, product: false };
  }
}

export function SettingsPage() {
  const { profile } = useAuth();
  const nav = profile?.role === "admin" ? adminNav : customerNav;

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState(loadPrefs);

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return toast.error("Password must be at least 8 characters.");
    if (password !== confirm) return toast.error("Passwords do not match.");

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated.");
    setPassword("");
    setConfirm("");
  }

  function togglePref(key: keyof typeof prefs) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    toast.success("Preference saved.");
  }

  return (
    <AppShell navItems={nav} title="Settings">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Password" subtitle="Update your account password." />
          <CardBody>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <Input label="New password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              <Input label="Confirm new password" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              <div className="flex justify-end pt-1">
                <Button type="submit" className="w-full sm:w-auto" loading={saving}>
                  <KeyRound className="size-4" /> Update password
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Notification preferences" subtitle="Choose what you'd like to be notified about." />
          <CardBody className="space-y-1">
            <PrefRow
              label="Transaction alerts"
              description="Notify me about new transactions."
              checked={prefs.transactions}
              onChange={() => togglePref("transactions")}
            />
            <PrefRow
              label="Security notices"
              description="Notify me about balance changes made by staff."
              checked={prefs.security}
              onChange={() => togglePref("security")}
            />
            <PrefRow
              label="Product updates"
              description="Occasional product updates."
              checked={prefs.product}
              onChange={() => togglePref("product")}
            />
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}

function PrefRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl px-2 py-3 hover:bg-slate-50">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <BellRing className="size-4" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-800">{label}</p>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
      </div>
      <button
        onClick={onChange}
        role="switch"
        aria-checked={checked}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-brand-600" : "bg-slate-200"}`}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}
