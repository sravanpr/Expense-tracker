import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction, signupAction } from "@/app/actions";
import { SetupChecklist } from "@/components/SetupChecklist";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    error?: string;
    message?: string;
  }>;
}) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return <SetupChecklist />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/");
  }

  const params = await searchParams;
  const isSignup = params.mode === "signup";

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-black text-xl">
            ₹
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">RupeeTrack</h1>
            <p className="text-xs text-slate-400">
              Personal Cloud-Synced Expense Tracker
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-bold text-white">
            {isSignup ? "Create your personal account" : "Welcome back"}
          </h2>
          <p className="text-xs text-slate-400">
            {isSignup
              ? "Sign up once, then disable public signups in Supabase Auth settings to lock the app exclusively to you."
              : "Sign in to sync your expenses, budgets, and recurring bills across devices."}
          </p>
        </div>

        {params.error && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {params.error}
          </div>
        )}

        {params.message && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
            {params.message}
          </div>
        )}

        <form
          action={isSignup ? signupAction : loginAction}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3 text-sm text-white outline-hidden focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Password
            </label>
            <input
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={6}
              required
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3 text-sm text-white outline-hidden focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-2xl bg-emerald-500 hover:bg-emerald-400 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
          >
            {isSignup ? "Create Account" : "Sign In"}
          </button>
        </form>

        <div className="text-center text-xs text-slate-400 pt-2 border-t border-slate-800">
          {isSignup ? (
            <>
              Already created your account?{" "}
              <Link
                href="/login"
                className="text-emerald-400 font-semibold hover:underline"
              >
                Sign In
              </Link>
            </>
          ) : (
            <>
              First time setting up?{" "}
              <Link
                href="/login?mode=signup"
                className="text-emerald-400 font-semibold hover:underline"
              >
                Create Personal Account
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
