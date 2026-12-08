"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { processDueRecurringRules } from "@/lib/recurring";
import { shiftMonthYear } from "@/lib/utils";
import type { EntryType, FrequencyType } from "@/lib/types";

export interface ActionResult {
  ok: boolean;
  error?: string;
  message?: string;
}

async function getAuthenticatedContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Session expired. Please sign in again.");
  }

  return { supabase, user };
}

// ============================================================================
// AUTH ACTIONS
// ============================================================================
export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect("/login?error=Please+enter+both+email+and+password");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signupAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || password.length < 6) {
    redirect(
      "/login?mode=signup&error=Password+must+be+at+least+6+characters"
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    redirect(`/login?mode=signup&error=${encodeURIComponent(error.message)}`);
  }

  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }

  redirect(
    "/login?message=Account+created!+Check+your+email+to+confirm+(or+disable+Confirm+Email+in+Supabase+Auth+settings)."
  );
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

// ============================================================================
// TRANSACTION ACTIONS
// ============================================================================
export async function saveTransactionAction(payload: {
  id?: string;
  amount: number;
  type: EntryType;
  category_id: string;
  transaction_date: string;
  note?: string;
}): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();

    const cleanAmount = Number(payload.amount);
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      return { ok: false, error: "Amount must be greater than ₹0." };
    }
    if (!payload.category_id) {
      return { ok: false, error: "Please select a category." };
    }

    const record = {
      user_id: user.id,
      amount: Math.round(cleanAmount * 100) / 100,
      type: payload.type,
      category_id: payload.category_id,
      transaction_date: payload.transaction_date,
      note: payload.note?.trim() || null,
    };

    if (payload.id) {
      const { error } = await supabase
        .from("transactions")
        .update(record)
        .eq("id", payload.id)
        .eq("user_id", user.id);

      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("transactions").insert(record);
      if (error) return { ok: false, error: error.message };
    }

    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save transaction",
    };
  }
}

export async function deleteTransactionAction(id: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete transaction",
    };
  }
}

// ============================================================================
// CATEGORY ACTIONS
// ============================================================================
export async function saveCategoryAction(payload: {
  id?: string;
  name: string;
  type: EntryType;
  icon: string;
  color: string;
}): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const cleanName = payload.name.trim();
    if (!cleanName) {
      return { ok: false, error: "Category name is required." };
    }

    const record = {
      user_id: user.id,
      name: cleanName,
      type: payload.type,
      icon: payload.icon || "Wallet",
      color: payload.color || "#10b981",
    };

    if (payload.id) {
      const { error } = await supabase
        .from("categories")
        .update(record)
        .eq("id", payload.id)
        .eq("user_id", user.id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("categories").insert(record);
      if (error) return { ok: false, error: error.message };
    }

    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save category",
    };
  }
}

export async function toggleArchiveCategoryAction(
  id: string,
  isArchived: boolean
): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const { error } = await supabase
      .from("categories")
      .update({ is_archived: isArchived })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update category",
    };
  }
}

// ============================================================================
// BUDGET ACTIONS
// ============================================================================
export async function saveBudgetAction(payload: {
  category_id: string | null;
  month_year: string;
  limit_amount: number;
}): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const cleanLimit = Number(payload.limit_amount);
    if (!Number.isFinite(cleanLimit) || cleanLimit <= 0) {
      return { ok: false, error: "Budget limit must be greater than ₹0." };
    }

    // Check if budget already exists for (user_id, month_year, category_id)
    let existingQuery = supabase
      .from("budgets")
      .select("id")
      .eq("user_id", user.id)
      .eq("month_year", payload.month_year);

    if (payload.category_id === null) {
      existingQuery = existingQuery.is("category_id", null);
    } else {
      existingQuery = existingQuery.eq("category_id", payload.category_id);
    }

    const { data: existing } = await existingQuery.maybeSingle();

    if (existing?.id) {
      const { error } = await supabase
        .from("budgets")
        .update({ limit_amount: Math.round(cleanLimit * 100) / 100 })
        .eq("id", existing.id)
        .eq("user_id", user.id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("budgets").insert({
        user_id: user.id,
        category_id: payload.category_id,
        month_year: payload.month_year,
        limit_amount: Math.round(cleanLimit * 100) / 100,
      });
      if (error) return { ok: false, error: error.message };
    }

    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save budget",
    };
  }
}

export async function deleteBudgetAction(id: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const { error } = await supabase
      .from("budgets")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to remove budget",
    };
  }
}

export async function copyPreviousMonthBudgetsAction(
  targetMonthYear: string
): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const prevMonth = shiftMonthYear(targetMonthYear, -1);

    const { data: prevBudgets, error: fetchErr } = await supabase
      .from("budgets")
      .select("*")
      .eq("user_id", user.id)
      .eq("month_year", prevMonth);

    if (fetchErr) return { ok: false, error: fetchErr.message };
    if (!prevBudgets || prevBudgets.length === 0) {
      return {
        ok: false,
        error: `No budgets found in ${prevMonth} to copy.`,
      };
    }

    const { data: currentBudgets } = await supabase
      .from("budgets")
      .select("category_id")
      .eq("user_id", user.id)
      .eq("month_year", targetMonthYear);

    const existingKeys = new Set(
      (currentBudgets ?? []).map((b) => b.category_id ?? "__OVERALL__")
    );

    const rowsToInsert = prevBudgets
      .filter((b) => !existingKeys.has(b.category_id ?? "__OVERALL__"))
      .map((b) => ({
        user_id: user.id,
        category_id: b.category_id,
        month_year: targetMonthYear,
        limit_amount: b.limit_amount,
      }));

    if (rowsToInsert.length === 0) {
      return {
        ok: true,
        message: "All budgets from last month are already set for this month.",
      };
    }

    const { error: insertErr } = await supabase
      .from("budgets")
      .insert(rowsToInsert);
    if (insertErr) return { ok: false, error: insertErr.message };

    revalidatePath("/");
    return {
      ok: true,
      message: `Copied ${rowsToInsert.length} budget(s) from ${prevMonth}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to copy budgets",
    };
  }
}

// ============================================================================
// RECURRING BILLS / SUBSCRIPTIONS ACTIONS
// ============================================================================
export async function saveRecurringRuleAction(payload: {
  id?: string;
  title: string;
  amount: number;
  type: EntryType;
  category_id: string;
  frequency: FrequencyType;
  next_run_date: string;
}): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const cleanTitle = payload.title.trim();
    const cleanAmount = Number(payload.amount);

    if (!cleanTitle) return { ok: false, error: "Title is required." };
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      return { ok: false, error: "Amount must be greater than ₹0." };
    }
    if (!payload.category_id) {
      return { ok: false, error: "Please choose a category." };
    }

    const record = {
      user_id: user.id,
      title: cleanTitle,
      amount: Math.round(cleanAmount * 100) / 100,
      type: payload.type,
      category_id: payload.category_id,
      frequency: payload.frequency,
      next_run_date: payload.next_run_date,
    };

    if (payload.id) {
      const { error } = await supabase
        .from("recurring_rules")
        .update(record)
        .eq("id", payload.id)
        .eq("user_id", user.id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("recurring_rules").insert(record);
      if (error) return { ok: false, error: error.message };
    }

    // Immediately process if next_run_date <= today
    await processDueRecurringRules(supabase, user.id);
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save recurring rule",
    };
  }
}

export async function toggleRecurringRuleAction(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const { error } = await supabase
      .from("recurring_rules")
      .update({ is_active: isActive })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { ok: false, error: error.message };
    if (isActive) {
      await processDueRecurringRules(supabase, user.id);
    }
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to toggle rule",
    };
  }
}

export async function deleteRecurringRuleAction(
  id: string
): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const { error } = await supabase
      .from("recurring_rules")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete rule",
    };
  }
}

export async function runRecurringNowAction(): Promise<ActionResult> {
  try {
    const { supabase, user } = await getAuthenticatedContext();
    const res = await processDueRecurringRules(supabase, user.id);
    revalidatePath("/");
    return {
      ok: true,
      message:
        res.processedRules > 0
          ? `Processed ${res.processedRules} due rule(s).`
          : "All recurring rules are already up to date.",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to process rules",
    };
  }
}
