import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/DashboardShell";
import { SetupChecklist } from "@/components/SetupChecklist";
import {
  ensureDefaultCategories,
  processDueRecurringRules,
} from "@/lib/recurring";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type {
  Budget,
  Category,
  MonthlyHistoryPoint,
  RecurringRule,
  Transaction,
} from "@/lib/types";
import {
  formatShortMonthLabel,
  getCurrentMonthYear,
  getMonthDateBounds,
  isValidMonthYear,
  shiftMonthYear,
} from "@/lib/utils";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return <SetupChecklist />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 1. Ensure default categories exist & catch up any due recurring bills on app open
  await ensureDefaultCategories(supabase, user.id);
  await processDueRecurringRules(supabase, user.id);

  // 2. Determine selected month (YYYY-MM)
  const params = await searchParams;
  const activeMonth = isValidMonthYear(params.month)
    ? params.month
    : getCurrentMonthYear();

  const { startDate, endDate } = getMonthDateBounds(activeMonth);

  // 6-month trend window (5 months prior -> activeMonth)
  const sixMonthsStart = getMonthDateBounds(
    shiftMonthYear(activeMonth, -5)
  ).startDate;

  // 3. Parallel database queries
  const [
    categoriesRes,
    monthTransactionsRes,
    budgetsRes,
    recurringRes,
    trendTransactionsRes,
  ] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("type", { ascending: true })
      .order("name", { ascending: true }),

    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .gte("transaction_date", startDate)
      .lte("transaction_date", endDate)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),

    supabase
      .from("budgets")
      .select("*")
      .eq("user_id", user.id)
      .eq("month_year", activeMonth),

    supabase
      .from("recurring_rules")
      .select("*")
      .eq("user_id", user.id)
      .order("is_active", { ascending: false })
      .order("next_run_date", { ascending: true }),

    supabase
      .from("transactions")
      .select("amount, type, transaction_date")
      .eq("user_id", user.id)
      .gte("transaction_date", sixMonthsStart)
      .lte("transaction_date", endDate),
  ]);

  // 4. Aggregate 6-month history series
  const historyKeys = Array.from({ length: 6 }, (_, i) =>
    shiftMonthYear(activeMonth, i - 5)
  );
  const historyBuckets = new Map<string, { income: number; expense: number }>(
    historyKeys.map((k) => [k, { income: 0, expense: 0 }])
  );

  for (const row of trendTransactionsRes.data ?? []) {
    const mKey = String(row.transaction_date).slice(0, 7);
    const bucket = historyBuckets.get(mKey);
    if (bucket) {
      if (row.type === "income") bucket.income += Number(row.amount);
      else bucket.expense += Number(row.amount);
    }
  }

  const history: MonthlyHistoryPoint[] = historyKeys.map((k) => ({
    month_year: k,
    label: formatShortMonthLabel(k),
    income: historyBuckets.get(k)?.income ?? 0,
    expense: historyBuckets.get(k)?.expense ?? 0,
  }));

  return (
    <DashboardShell
      userEmail={user.email ?? "Personal Account"}
      monthYear={activeMonth}
      categories={(categoriesRes.data ?? []) as Category[]}
      transactions={(monthTransactionsRes.data ?? []) as Transaction[]}
      budgets={(budgetsRes.data ?? []) as Budget[]}
      recurringRules={(recurringRes.data ?? []) as RecurringRule[]}
      history={history}
    />
  );
}
