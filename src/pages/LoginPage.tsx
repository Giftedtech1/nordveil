import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowRight, Landmark, BarChart3, BellRing } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function LoginPage() {
  const { session, profile, signIn, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && session && profile) {
    const dest = (location.state as { from?: Location })?.from?.pathname;
    return <Navigate to={dest || (profile.role === "admin" ? "/admin" : "/dashboard")} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const { error } = await signIn(email, password);
    setSubmitting(false);
    if (error) {
      setError(error);
      toast.error("Sign-in failed — check your credentials.");
      return;
    }
    toast.success("Welcome back.");
    navigate("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="grid flex-1 lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-navy-950 p-12 text-white lg:flex">
          <div className="absolute -right-24 -top-24 size-96 rounded-full bg-brand-700/30 blur-3xl" />
          <div className="absolute -bottom-32 -left-16 size-96 rounded-full bg-accent-500/10 blur-3xl" />

          <div className="relative flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-brand-600">
              <ShieldCheck className="size-5" />
            </div>
            <span className="font-display text-xl font-bold">Nordveil</span>
          </div>

          <div className="relative max-w-md">
            <h2 className="font-display text-3xl font-bold leading-tight">A calm, modern banking experience.</h2>
            <p className="mt-4 text-sm leading-relaxed text-navy-200">
              Balances, transactions, transfers, and a full admin control panel — all in one clean dashboard.
            </p>

            <div className="mt-10 space-y-5">
              <Feature icon={Landmark} title="Multi-account overview" text="Track balances and IBANs across every account." />
              <Feature icon={BarChart3} title="Spending insights" text="Income vs. expense summaries and category breakdowns." />
              <Feature icon={BellRing} title="Live updates" text="Admin changes reflect on customer dashboards instantly." />
            </div>
          </div>

          <p className="relative text-xs text-navy-400">© {new Date().getFullYear()} Nordveil.</p>
        </div>

        <div className="flex items-center justify-center bg-slate-50 px-4 py-8 sm:px-6 sm:py-12">
          <div className="w-full max-w-sm">
            <div className="mb-8 lg:hidden">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-navy-950">
                  <ShieldCheck className="size-5 text-white" />
                </div>
                <span className="font-display text-lg font-bold text-navy-950">Nordveil</span>
              </div>
            </div>

            <h1 className="font-display text-2xl font-bold text-slate-900">Sign in to your account</h1>
            <p className="mt-1.5 text-sm text-slate-500">Access your balances, transactions, and more.</p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <Input
                label="Email"
                type="email"
                required
                placeholder="you@nordveil.demo"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
              />
              <div className="relative">
                <Input
                  label="Password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>

              {error && <p className="text-sm font-medium text-red-600">{error}</p>}

              <Button type="submit" className="w-full" loading={submitting}>
                Sign in <ArrowRight className="size-4" />
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon: Icon, title, text }: { icon: typeof Landmark; title: string; text: string }) {
  return (
    <div className="flex gap-3.5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
        <Icon className="size-5 text-brand-300" />
      </div>
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs text-navy-300">{text}</p>
      </div>
    </div>
  );
}
