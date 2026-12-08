"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Trash2,
} from "lucide-react";
import {
  deleteRecurringRuleAction,
  runRecurringNowAction,
  saveRecurringRuleAction,
  toggleRecurringRuleAction,
} from "@/app/actions";
import type {
  Category,
  EntryType,
  FrequencyType,
  RecurringRule,
} from "@/lib/types";
import {
  formatINR,
  formatReadableDate,
  getTodayDateString,
} from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";

interface RecurringViewProps {
  rules: RecurringRule[];
  categories: Category[];
}

export function RecurringView({ rules, categories }: RecurringViewProps) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<EntryType>("expense");
  const [frequency, setFrequency] = useState<FrequencyType>("monthly");
  const [nextDate, setNextDate] = useState(getTodayDateString());
  const [categoryId, setCategoryId] = useState(
    categories.find((c) => c.type === "expense" && !c.is_archived)?.id ?? ""
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type && !c.is_archived),
    [categories, type]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const handleTypeSwitch = (newType: EntryType) => {
    setType(newType);
    const firstMatch = categories.find(
      (c) => c.type === newType && !c.is_archived
    );
    setCategoryId(firstMatch?.id ?? "");
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const parsedAmount = parseFloat(amount);
    if (!title.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFeedback("Enter a valid title and amount.");
      return;
    }

    startTransition(async () => {
      const res = await saveRecurringRuleAction({
        title,
        amount: parsedAmount,
        type,
        category_id: categoryId || filteredCategories[0]?.id || "",
        frequency,
        next_run_date: nextDate,
      });

      if (!res.ok) {
        setFeedback(res.error ?? "Failed to create rule.");
        return;
      }
      setTitle("");
      setAmount("");
      setFeedback("Recurring rule saved and synced!");
    });
  };

  const handleSyncNow = () => {
    startTransition(async () => {
      const res = await runRecurringNowAction();
      setFeedback(res.message ?? res.error ?? null);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            Recurring Bills & Subscriptions
          </h2>
          <p className="text-xs text-slate-400">
            Auto-logs due rent, Wi-Fi, OTT subscriptions, SIPs, or salary on
            schedule
          </p>
        </div>

        <button
          type="button"
          disabled={isPending}
          onClick={handleSyncNow}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300 transition cursor-pointer"
        >
          <RefreshCw size={14} className={isPending ? "animate-spin" : ""} />
          <span>Run Due Check Now</span>
        </button>
      </div>

      {/* Add Recurring Rule Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Bill / Income Title
            </label>
            <input
              type="text"
              placeholder="e.g., Netflix, Broadband, House Rent"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              inputMode="decimal"
              min="1"
              step="0.01"
              placeholder="e.g., 649"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Type
            </label>
            <select
              value={type}
              onChange={(e) => handleTypeSwitch(e.target.value as EntryType)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
            >
              <option value="expense">Expense / Bill</option>
              <option value="income">Recurring Income</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
              required
            >
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Frequency
            </label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as FrequencyType)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Next Due Date
            </label>
            <input
              type="date"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
              required
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-400">
            Tip: Setting Next Due Date to today immediately logs today&apos;s
            occurrence and schedules the next cycle.
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-slate-950 transition cursor-pointer"
          >
            {isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            <span>Add Recurring Rule</span>
          </button>
        </div>
      </form>

      {feedback && (
        <p className="rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2 text-xs text-emerald-300">
          {feedback}
        </p>
      )}

      {/* Active & Paused Rules List */}
      {rules.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-800 p-10 text-center space-y-2">
          <Repeat className="mx-auto text-slate-600" size={28} />
          <p className="text-sm text-slate-400">
            No recurring subscriptions or salary rules yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule) => {
            const cat = categoryMap.get(rule.category_id);
            return (
              <div
                key={rule.id}
                className={`rounded-2xl border p-4 flex items-center justify-between gap-3 transition ${
                  rule.is_active
                    ? "border-slate-800 bg-slate-900/70"
                    : "border-slate-800/50 bg-slate-950/50 opacity-60"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryIcon
                    name={cat?.icon ?? "Wallet"}
                    color={cat?.color ?? "#10b981"}
                    size={18}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-white truncate">
                        {rule.title}
                      </p>
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] uppercase font-semibold text-slate-300">
                        {rule.frequency}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Next: {formatReadableDate(rule.next_run_date)} •{" "}
                      {cat?.name ?? "Category"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm font-bold mr-1 ${
                      rule.type === "income"
                        ? "text-emerald-400"
                        : "text-rose-300"
                    }`}
                  >
                    {rule.type === "income" ? "+" : "-"}
                    {formatINR(Number(rule.amount))}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await toggleRecurringRuleAction(
                          rule.id,
                          !rule.is_active
                        );
                      })
                    }
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                    title={rule.is_active ? "Pause rule" : "Resume rule"}
                  >
                    {rule.is_active ? <Pause size={15} /> : <Play size={15} />}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await deleteRecurringRuleAction(rule.id);
                      })
                    }
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition"
                    title="Delete rule"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
