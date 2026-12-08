import type { SupabaseClient } from "@supabase/supabase-js";
import type { RecurringRule } from "./types";
import { advanceDateByFrequency, getTodayDateString } from "./utils";

export async function processDueRecurringRules(
  supabase: SupabaseClient,
  userId?: string
): Promise<{ processedRules: number; insertedTransactions: number }> {
  const today = getTodayDateString();

  let query = supabase
    .from("recurring_rules")
    .select("*")
    .eq("is_active", true)
    .lte("next_run_date", today);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data: dueRules, error } = await query;
  if (error || !dueRules || dueRules.length === 0) {
    return { processedRules: 0, insertedTransactions: 0 };
  }

  let insertedTransactions = 0;

  for (const rawRule of dueRules) {
    const rule = rawRule as RecurringRule;
    let cursorDate = rule.next_run_date;
    let safetyCounter = 0;

    // Catch up all due occurrences up to today (cap at 36 cycles to guard against malformed old dates)
    while (cursorDate <= today && safetyCounter < 36) {
      safetyCounter += 1;

      // Upsert with ignoreDuplicates thanks to uq_recurring_occurrence unique index
      const { error: insertErr } = await supabase.from("transactions").upsert(
        {
          user_id: rule.user_id,
          category_id: rule.category_id,
          amount: Number(rule.amount),
          type: rule.type,
          transaction_date: cursorDate,
          note: `${rule.title} (Auto-logged recurring)`,
          recurring_rule_id: rule.id,
        },
        {
          onConflict: "recurring_rule_id,transaction_date",
          ignoreDuplicates: true,
        }
      );

      if (!insertErr) {
        insertedTransactions += 1;
      }

      cursorDate = advanceDateByFrequency(cursorDate, rule.frequency);
    }

    await supabase
      .from("recurring_rules")
      .update({ next_run_date: cursorDate })
      .eq("id", rule.id);
  }

  return {
    processedRules: dueRules.length,
    insertedTransactions,
  };
}

export const DEFAULT_CATEGORIES = [
  { name: "Food & Dining", type: "expense", icon: "Utensils", color: "#f97316" },
  { name: "Groceries", type: "expense", icon: "ShoppingBag", color: "#10b981" },
  { name: "Transport", type: "expense", icon: "Car", color: "#3b82f6" },
  { name: "Bills & Utilities", type: "expense", icon: "Zap", color: "#eab308" },
  { name: "Rent & Housing", type: "expense", icon: "Home", color: "#8b5cf6" },
  { name: "Shopping", type: "expense", icon: "Gift", color: "#ec4899" },
  { name: "Health", type: "expense", icon: "HeartPulse", color: "#ef4444" },
  { name: "Entertainment", type: "expense", icon: "Film", color: "#06b6d4" },
  { name: "Salary", type: "income", icon: "Briefcase", color: "#10b981" },
  { name: "Freelance & Other", type: "income", icon: "TrendingUp", color: "#14b8a6" },
] as const;

/**
 * Fallback seeder in case a user existed before running the auth trigger in schema.sql
 */
export async function ensureDefaultCategories(
  supabase: SupabaseClient,
  userId: string
) {
  const { count, error } = await supabase
    .from("categories")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId);

  if (!error && count === 0) {
    await supabase.from("categories").insert(
      DEFAULT_CATEGORIES.map((c) => ({
        user_id: userId,
        name: c.name,
        type: c.type,
        icon: c.icon,
        color: c.color,
      }))
    );
  }
}
