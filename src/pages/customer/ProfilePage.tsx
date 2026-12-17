import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Save } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { customerNav, adminNav } from "@/components/layout/navConfig";
import { useAuth } from "@/contexts/AuthContext";
import { useAccount } from "@/hooks/useAccount";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { RoleBadge } from "@/components/ui/Badge";
import { supabase } from "@/lib/supabase";
import { initials, maskIban } from "@/lib/utils";

const AVATAR_COLORS = ["#2850c2", "#0fa571", "#c2410c", "#7c3aed", "#0f766e", "#be123c"];

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const { account } = useAccount(profile?.id);
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [color, setColor] = useState(profile?.avatar_color ?? AVATAR_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const nav = profile?.role === "admin" ? adminNav : customerNav;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim(), phone: phone.trim() || null, avatar_color: color })
      .eq("id", profile.id);
    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Profile updated.");
    refreshProfile();
  }

  return (
    <AppShell navItems={nav} title="Profile">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardBody className="flex flex-col items-center py-8 text-center">
            <span
              className="mb-4 flex size-20 items-center justify-center rounded-full text-2xl font-bold text-white"
              style={{ backgroundColor: color }}
            >
              {initials(fullName || "User")}
            </span>
            <p className="font-display text-lg font-semibold text-slate-900">{profile?.full_name}</p>
            <p className="text-sm text-slate-500">{profile?.email}</p>
            <div className="mt-3">{profile && <RoleBadge role={profile.role} />}</div>
            {account && (
              <div className="mt-6 w-full rounded-xl bg-slate-50 p-4 text-left">
                <p className="text-xs font-medium text-slate-500">Account</p>
                <p className="mt-1 font-mono text-sm text-slate-700">{maskIban(account.iban)}</p>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Personal details" subtitle="These make up your public profile." />
          <CardBody>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input label="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                <Input label="Email" value={profile?.email ?? ""} disabled hint="Managed via Supabase Auth" />
              </div>
              <Input label="Phone (optional)" placeholder="+31 6 1234 5678" value={phone} onChange={(e) => setPhone(e.target.value)} />

              <div>
                <p className="mb-2 text-sm font-medium text-slate-700">Avatar color</p>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className="size-8 rounded-full ring-offset-2 transition-all"
                      style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : "none" }}
                      aria-label={`Choose color ${c}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" className="w-full sm:w-auto" loading={saving}>
                  <Save className="size-4" /> Save changes
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}
