import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-navy-950 text-white">
        <ShieldCheck className="size-7" />
      </div>
      <h1 className="font-display text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="max-w-sm text-sm text-slate-500">This page doesn't exist in Nordveil.</p>
      <Link to="/">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}
