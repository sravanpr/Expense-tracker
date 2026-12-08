"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { saveTransactionAction } from "@/app/actions";
import type { Category, EntryType, Transaction } from "@/lib/types";
import { getTodayDateString } from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  editingTransaction?: Transaction | null;
}

const QUICK_CHIPS = [50, 100, 250, 500, 1000];

export function QuickAddModal({
  isOpen,
  onClose,
  categories,
  editingTransaction,
}: QuickAddModalProps) {
  const [type, setType] = useState<EntryType>("expense");
  const [amount, setAmount] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [date, setDate] = useState<string>(getTodayDateString());
  const [note, setNote] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const amountInputRef = useRef<HTMLInputElement>(null);

  const visibleCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          c.type === type &&
          (!c.is_archived || c.id === editingTransaction?.category_id)
      ),
    [categories, type, editingTransaction]
  );

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setCategoryId(editingTransaction.category_id);
      setDate(editingTransaction.transaction_date);
      setNote(editingTransaction.note ?? "");
    } else {
      setType("expense");
      setAmount("");
      const firstExpense = categories.find(
        (c) => c.type === "expense" && !c.is_archived
      );
      setCategoryId(firstExpense?.id ?? "");
      setDate(getTodayDateString());
      setNote("");
    }

    const timer = setTimeout(() => {
      amountInputRef.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, [isOpen, editingTransaction, categories]);

  // Keep category valid when toggling Expense <-> Income
  useEffect(() => {
    if (!isOpen) return;
    const stillValid = visibleCategories.some((c) => c.id === categoryId);
    if (!stillValid) {
      setCategoryId(visibleCategories[0]?.id ?? "");
    }
  }, [type, visibleCategories, categoryId, isOpen]);

  if (!isOpen) return null;

  const handleAddChip = (val: number) => {
    const current = parseFloat(amount) || 0;
    setAmount(String(Math.round((current + val) * 100) / 100));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseFloat(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Enter a valid amount greater than ₹0.");
      return;
    }
    if (!categoryId) {
      setError("Select a category first.");
      return;
    }

    startTransition(async () => {
      const res = await saveTransactionAction({
        id: editingTransaction?.id,
        amount: parsedAmount,
        type,
        category_id: categoryId,
        transaction_date: date,
        note,
      });

      if (!res.ok) {
        setError(res.error ?? "Could not save transaction.");
        return;
      }
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">
            {editingTransaction ? "Edit Entry" : "Quick Log"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Expense / Income Segmented Control */}
          <div className="grid grid-cols-2 rounded-2xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`rounded-xl py-2 text-sm font-semibold transition ${
                type === "expense"
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              className={`rounded-xl py-2 text-sm font-semibold transition ${
                type === "income"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Income
            </button>
          </div>

          {/* Giant Mobile Keypad Amount Field */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/90 px-4 py-3.5 focus-within:border-emerald-500/60 transition">
            <label className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Amount (INR)
            </label>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-3xl font-bold text-slate-400">₹</span>
              <input
                ref={amountInputRef}
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-transparent text-3xl font-bold text-white outline-hidden placeholder:text-slate-700"
                required
              />
            </div>

            <div className="flex flex-wrap gap-1.5 mt-3">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleAddChip(chip)}
                  className="rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300 transition"
                >
                  +₹{chip}
                </button>
              ))}
              {amount && (
                <button
                  type="button"
                  onClick={() => setAmount("")}
                  className="rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1 text-xs font-medium text-rose-300 hover:border-rose-500/40 transition ml-auto"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* 1-Tap Visual Category Grid */}
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Tap Category
            </label>
            {visibleCategories.length === 0 ? (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                No active {type} categories found. Add one in the Categories
                tab!
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                {visibleCategories.map((cat) => {
                  const selected = cat.id === categoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition ${
                        selected
                          ? "border-emerald-500 bg-emerald-500/10 text-white"
                          : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <CategoryIcon name={cat.icon} color={cat.color} size={16} />
                      <span className="text-[11px] font-medium leading-tight line-clamp-1">
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Note (optional)
              </label>
              <input
                type="text"
                maxLength={120}
                placeholder="e.g., Chai, Swiggy, Petrol..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Check size={18} strokeWidth={2.5} />
                <span>
                  {editingTransaction ? "Update Entry" : `Save ${type === "expense" ? "Expense" : "Income"}`}
                </span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
