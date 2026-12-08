"use client";

import { useMemo, useState, useTransition } from "react";
import { Copy, Loader2, Plus, Trash2 } from "lucide-react";
import {
  copyPreviousMonthBudgetsAction,
  deleteBudgetAction,
  saveBudgetAction,
} from "@/app/actions";
import type { Budget, Category, Transaction } from "@/lib/types";
import { formatINR, formatMonthLabel } from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";

interface BudgetsViewProps {
  monthYear: string;
  budgets: Budget[];
  categories: Category[];
  transactions: Transaction[];
}

export function BudgetsView({
  monthYear,
  budgets,
  categories,
  transactions,
}: BudgetsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("__OVERALL__");
  const [limitAmount, setLimitAmount] = useState<string>("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense" && !c.is_archived),
    [categories]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const { totalExpense, spentByCategory } = useMemo(() => {
    let total = 0;
    const byCat = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      const amt = Number(tx.amount);
      total += amt;
      byCat.set(tx.category_id, (byCat.get(tx.category_id) ?? 0) + amt);
    }
    return { totalExpense: total, spentByCategory: byCat };
  }, [transactions]);

  const overallBudget = budgets.find((b) => b.category_id === null);
  const categoryBudgets = budgets.filter((b) => b.category_id !== null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const parsed = parseFloat(limitAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFeedback({ type: "err", text: "Enter a budget amount above ₹0." });
      return;
    }

    startTransition(async () => {
      const res = await saveBudgetAction({
        category_id:
          selectedCategory === "__OVERALL__" ? null : selectedCategory,
        month_year: monthYear,
        limit_amount: parsed,
      });
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: res.error ?? "Failed to save budget.",
        });
        return;
      }
      setLimitAmount("");
      setFeedback({ type: "ok", text: "Budget saved!" });
    });
  };

  const handleCopyPrevious = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await copyPreviousMonthBudgetsAction(monthYear);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error ?? "Could not copy." });
      } else {
        setFeedback({
          type: "ok",
          text: res.message ?? "Copied previous month budgets.",
        });
      }
    });
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      await deleteBudgetAction(id);
    });
  };

  const renderProgressColor = (pct: number) => {
    if (pct >= 100) return "bg-rose-500";
    if (pct >= 75) return "bg-amber-400";
    return "bg-emerald-400";
  };

  return (
    <div className="space-y-6">
      {/* Header & Copy Previous Month */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            Monthly Budgets • {formatMonthLabel(monthYear)}
          </h2>
          <p className="text-xs text-slate-400">
            Set an overall monthly cap and category-specific limits
          </p>
        </div>

        <button
          type="button"
          disabled={isPending}
          onClick={handleCopyPrevious}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300 transition cursor-pointer"
        >
          <Copy size={14} />
          <span>Copy Last Month&apos;s Limits</span>
        </button>
      </div>

      {/* Add / Update Budget Form */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Target Scope
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
          >
            <option value="__OVERALL__">Overall Monthly Cap</option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Monthly Limit (₹)
          </label>
          <input
            type="number"
            inputMode="decimal"
            min="1"
            step="1"
            placeholder="e.g., 25000"
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 py-2.5 px-4 text-sm font-bold text-slate-950 transition cursor-pointer"
        >
          {isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          <span>Set Budget Limit</span>
        </button>
      </form>

      {feedback && (
        <p
          className={`rounded-xl px-3.5 py-2 text-xs border ${
            feedback.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          {feedback.text}
        </p>
      )}

      {/* Overall Monthly Cap Card */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              Overall Monthly Spending Limit
            </span>
            {overallBudget ? (
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-white">
                  {formatINR(totalExpense)}
                </span>
                <span className="text-sm text-slate-400">
                  of {formatINR(Number(overallBudget.limit_amount))}
                </span>
              </div>
            ) : (
              <p className="text-sm text-slate-400 mt-1">
                No overall monthly cap set yet. Total spent so far:{" "}
                <strong className="text-white">{formatINR(totalExpense)}</strong>
              </p>
            )}
          </div>

          {overallBudget && (
            <button
              type="button"
              onClick={() => handleDelete(overallBudget.id)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition"
              title="Remove overall budget"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>

        {overallBudget && (
          <>
            {(() => {
              const limit = Number(overallBudget.limit_amount);
              const pct = limit > 0 ? (totalExpense / limit) * 100 : 0;
              const remaining = limit - totalExpense;
              return (
                <div className="space-y-2">
                  <div className="h-3 w-full rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${renderProgressColor(
                        pct
                      )}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">{pct.toFixed(1)}% used</span>
                    <span
                      className={
                        remaining >= 0
                          ? "text-emerald-300 font-medium"
                          : "text-rose-300 font-semibold"
                      }
                    >
                      {remaining >= 0
                        ? `${formatINR(remaining)} left`
                        : `Over by ${formatINR(Math.abs(remaining))}`}
                    </span>
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </div>

      {/* Category Budgets Grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-200">
          Category Budget Caps ({categoryBudgets.length})
        </h3>
        {categoryBudgets.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-500">
            No category limits configured for this month yet. Choose a category
            above to add one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categoryBudgets.map((b) => {
              const cat = b.category_id ? categoryMap.get(b.category_id) : null;
              const spent = b.category_id
                ? spentByCategory.get(b.category_id) ?? 0
                : 0;
              const limit = Number(b.limit_amount);
              const pct = limit > 0 ? (spent / limit) * 100 : 0;
              const remaining = limit - spent;

              return (
                <div
                  key={b.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CategoryIcon
                        name={cat?.icon ?? "Wallet"}
                        color={cat?.color ?? "#10b981"}
                        size={16}
                      />
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {cat?.name ?? "Category"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {formatINR(spent)} / {formatINR(limit)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition"
                      title="Remove budget"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${renderProgressColor(
                        pct
                      )}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">{pct.toFixed(0)}%</span>
                    <span
                      className={
                        remaining >= 0
                          ? "text-emerald-300"
                          : "text-rose-300 font-semibold"
                      }
                    >
                      {remaining >= 0
                        ? `${formatINR(remaining)} remaining`
                        : `Exceeded by ${formatINR(Math.abs(remaining))}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
