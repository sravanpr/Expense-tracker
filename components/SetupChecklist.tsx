import { Database, KeyRound, ShieldCheck, Terminal } from "lucide-react";

export function SetupChecklist() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-1 text-xs font-medium text-emerald-300">
          <span>RupeeTrack V1</span>
          <span>•</span>
          <span>Setup Required</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Connect your free Supabase database
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Your app compiled cleanly, and only needs your Supabase URL and Anon
            Key in <code className="text-emerald-300">.env.local</code> to go
            live.
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <Database className="text-emerald-400 shrink-0 mt-0.5" size={20} />
            <div className="text-sm space-y-1">
              <p className="font-semibold text-slate-200">
                1. Create a free Supabase project & run SQL
              </p>
              <p className="text-slate-400">
                Create a free project at{" "}
                <span className="text-slate-200">supabase.com</span>, open the{" "}
                <strong>SQL Editor</strong>, paste the contents of{" "}
                <code className="text-emerald-300">supabase/schema.sql</code>,
                and click <strong>Run</strong>.
              </p>
            </div>
          </div>

          <div className="flex gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <KeyRound className="text-emerald-400 shrink-0 mt-0.5" size={20} />
            <div className="text-sm space-y-2 w-full">
              <p className="font-semibold text-slate-200">
                2. Copy <code className="text-slate-300">.env.example</code> to{" "}
                <code className="text-emerald-300">.env.local</code>
              </p>
              <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-300 border border-slate-800">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...`}
              </pre>
            </div>
          </div>

          <div className="flex gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <Terminal className="text-emerald-400 shrink-0 mt-0.5" size={20} />
            <div className="text-sm space-y-1">
              <p className="font-semibold text-slate-200">
                3. Restart the dev server
              </p>
              <p className="text-slate-400">
                Stop and re-run{" "}
                <code className="text-emerald-300">npm run dev</code>, create
                your personal login, and start tracking.
              </p>
            </div>
          </div>

          <div className="flex gap-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <ShieldCheck
              className="text-emerald-400 shrink-0 mt-0.5"
              size={20}
            />
            <div className="text-sm space-y-1">
              <p className="font-semibold text-emerald-200">
                Single-User Privacy Tip
              </p>
              <p className="text-slate-400">
                Once you create your account, toggle off{" "}
                <strong>Allow new users to sign up</strong> in Supabase{" "}
                <em>Authentication → Sign In / Providers</em> so nobody else can
                register on your personal tracker.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
