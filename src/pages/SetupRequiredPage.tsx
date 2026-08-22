import { ShieldAlert, Terminal } from "lucide-react";

export function SetupRequiredPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
            <ShieldAlert className="size-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">Nordveil — setup needed</h1>
            <p className="text-sm text-slate-500">Connect a Supabase project to get started.</p>
          </div>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-slate-600">
          This app stores its data in Supabase, and no connection has been configured yet.
        </p>

        <ol className="mb-5 space-y-3 text-sm text-slate-600">
          <li className="flex gap-2.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">1</span>
            Create a free project at supabase.com.
          </li>
          <li className="flex gap-2.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">2</span>
            Run <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">supabase/schema.sql</code> in the SQL editor.
          </li>
          <li className="flex gap-2.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">3</span>
            Copy <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env.example</code> to{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env</code> and fill in your project URL + anon key.
          </li>
          <li className="flex gap-2.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">4</span>
            Run <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">npm run seed</code> to create sample users.
          </li>
        </ol>

        <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs text-slate-300">
          <Terminal className="size-4 shrink-0" />
          <span>Full instructions are in README.md</span>
        </div>
      </div>
    </div>
  );
}
