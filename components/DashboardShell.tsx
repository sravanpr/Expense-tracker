"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Pencil,
  PieChart,
  Plus,
  Repeat,
  Search,
  Target,
  Trash2,
  Wallet,
} from "lucide-react";
import { deleteTransactionAction, signOutAction } from "@/app/actions";
import type {
  Budget,
  Category,
  MonthlyHistoryPoint,
  RecurringRule,
  Transaction,
} from "@/lib/types";
import {
  formatINR,
  formatMonthLabel,
  formatReadableDate,
  shiftMonthYear,
} from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";
import { QuickAddModal } from "./QuickAddModal";
import { AnalyticsCharts } from "./AnalyticsCharts";
import { BudgetsView } from "./BudgetsView";
import { RecurringView } from "./RecurringView";
import { CategoriesView } from "./CategoriesView";

type TabKey =
  | "overview"
  | "transactions"
  | "budgets"
  | "analytics"
  | "recurring"
  | "categories";

interface DashboardShellProps {
  userEmail: string;
  monthYear: string;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  history: MonthlyHistoryPoint[];
}

export function DashboardShell({
  userEmail,
  monthYear,
  categories,
  transactions,
  budgets,
  recurringRules,
  history,
}: DashboardShellProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "expense" | "income">(
    "all"
  );
  const [isPending, startTransition] = useTransition();

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  // Monthly KPI Summary
  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.type === "income") income += Number(tx.amount);
      else expense += Number(tx.amount);
    }
    const savings = income - expense;
    const savingsRate = income > 0 ? (savings / income) * 100 : 0;
    const overallBudget = budgets.find((b) => b.category_id === null);
    const budgetLimit = overallBudget ? Number(overallBudget.limit_amount) : null;
    return { income, expense, savings, savingsRate, budgetLimit };
  }, [transactions, budgets]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (filterType !== "all" && tx.type !== filterType) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const catName = categoryMap.get(tx.category_id)?.name.toLowerCase() ?? "";
      const note = tx.note?.toLowerCase() ?? "";
      return (
        catName.includes(q) ||
        note.includes(q) ||
        String(tx.amount).includes(q)
      );
    });
  }, [transactions, filterType, searchQuery, categoryMap]);

  const navigateMonth = (delta: number) => {
    const nextMonth = shiftMonthYear(monthYear, delta);
    router.push(`/?month=${nextMonth}`);
  };

  const openNewEntry = () => {
    setEditingTx(null);
    setIsQuickAddOpen(true);
  };

  const openEditEntry = (tx: Transaction) => {
    setEditingTx(tx);
    setIsQuickAddOpen(true);
  };

  const handleDeleteTx = (id: string) => {
    startTransition(async () => {
      await deleteTransactionAction(id);
    });
  };

  const navItems: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] =
    [
      { key: "overview", label: "Overview", icon: LayoutDashboard },
      { key: "transactions", label: "Entries", icon: ListOrdered },
      { key: "budgets", label: "Budgets", icon: Target },
      { key: "analytics", label: "Analytics", icon: PieChart },
      { key: "recurring", label: "Recurring", icon: Repeat },
      { key: "categories", label: "Categories", icon: FolderKanban },
    ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row pb-24 md:pb-0">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800/80 bg-slate-900/60 p-5 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-1">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-black text-lg">
              ₹
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-tight">
                RupeeTrack
              </h1>
              <p className="text-[11px] text-slate-400 truncate max-w-[150px]">
                {userEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewEntry}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 py-3 px-4 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/15 transition cursor-pointer"
          >
            <Plus size={18} strokeWidth={2.5} />
            <span>Quick Log</span>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                    active
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <form action={signOutAction}>
          <button
            type="submit"
            className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-400 hover:bg-slate-800/60 hover:text-rose-300 transition cursor-pointer"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </form>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 md:pl-64">
        <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {/* TOP BAR: BRAND (MOBILE) + MONTH SWITCHER */}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 md:hidden">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-black">
                ₹
              </div>
              <span className="font-bold text-white">RupeeTrack</span>
            </div>

            <div className="flex items-center gap-1 rounded-2xl border border-slate-800 bg-slate-900/90 p-1">
              <button
                type="button"
                onClick={() => navigateMonth(-1)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="px-3 text-sm font-bold text-white min-w-[135px] text-center">
                {formatMonthLabel(monthYear)}
              </span>
              <button
                type="button"
                onClick={() => navigateMonth(1)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Mobile Secondary Tabs (Recurring & Categories + Logout) */}
            <div className="flex items-center gap-1.5 md:hidden">
              <button
                type="button"
                onClick={() => setActiveTab("recurring")}
                className={`rounded-xl p-2 border ${
                  activeTab === "recurring"
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-800 bg-slate-900 text-slate-400"
                }`}
                title="Recurring Bills"
              >
                <Repeat size={17} />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("categories")}
                className={`rounded-xl p-2 border ${
                  activeTab === "categories"
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-800 bg-slate-900 text-slate-400"
                }`}
                title="Custom Categories"
              >
                <FolderKanban size={17} />
              </button>
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="rounded-xl p-2 border border-slate-800 bg-slate-900 text-slate-400 hover:text-rose-300"
                  title="Sign Out"
                >
                  <LogOut size={17} />
                </button>
              </form>
            </div>
          </header>

          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* 3 KPI SUMMARY CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                    <span>Monthly Expenses</span>
                    <span className="rounded-full bg-rose-500/15 p-1.5 text-rose-400">
                      <ArrowUpRight size={15} />
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-white mt-2">
                    {formatINR(summary.expense)}
                  </p>
                  {summary.budgetLimit ? (
                    <p className="text-xs text-slate-400 mt-1">
                      {((summary.expense / summary.budgetLimit) * 100).toFixed(
                        0
                      )}
                      % of {formatINR(summary.budgetLimit)} cap
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab("budgets")}
                      className="text-xs text-emerald-400 hover:underline mt-1"
                    >
                      + Set monthly budget cap
                    </button>
                  )}
                </div>

                <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                    <span>Monthly Income</span>
                    <span className="rounded-full bg-emerald-500/15 p-1.5 text-emerald-400">
                      <ArrowDownRight size={15} />
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-white mt-2">
                    {formatINR(summary.income)}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {
                      transactions.filter((t) => t.type === "income").length
                    }{" "}
                    income entries
                  </p>
                </div>

                <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                    <span>Net Savings</span>
                    <span className="rounded-full bg-sky-500/15 p-1.5 text-sky-400">
                      <Wallet size={15} />
                    </span>
                  </div>
                  <p
                    className={`text-2xl font-bold mt-2 ${
                      summary.savings >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {summary.savings >= 0 ? "+" : ""}
                    {formatINR(summary.savings)}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {summary.income > 0
                      ? `${summary.savingsRate.toFixed(1)}% savings rate`
                      : "Log income to track savings %"}
                  </p>
                </div>
              </div>

              {/* CHARTS SNAPSHOT */}
              <AnalyticsCharts
                monthYear={monthYear}
                transactions={transactions}
                categories={categories}
                history={history}
              />

              {/* RECENT TRANSACTIONS PREVIEW */}
              <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">
                    Recent Entries
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("transactions")}
                    className="text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
                  >
                    View all ({transactions.length})
                  </button>
                </div>

                {transactions.length === 0 ? (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-slate-400">
                      No entries recorded for {formatMonthLabel(monthYear)} yet.
                    </p>
                    <button
                      type="button"
                      onClick={openNewEntry}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
                    >
                      <Plus size={15} />
                      <span>Log Your First Spend</span>
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/70">
                    {transactions.slice(0, 7).map((tx) => {
                      const cat = categoryMap.get(tx.category_id);
                      return (
                        <div
                          key={tx.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CategoryIcon
                              name={cat?.icon ?? "Wallet"}
                              color={cat?.color ?? "#10b981"}
                              size={17}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {tx.note || cat?.name || "Entry"}
                              </p>
                              <p className="text-xs text-slate-400">
                                {cat?.name} •{" "}
                                {formatReadableDate(tx.transaction_date)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-sm font-bold ${
                                tx.type === "income"
                                  ? "text-emerald-400"
                                  : "text-slate-100"
                              }`}
                            >
                              {tx.type === "income" ? "+" : "-"}
                              {formatINR(Number(tx.amount))}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditEntry(tx)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-white"
                              title="Edit"
                            >
                              <Pencil size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* FULL TRANSACTIONS TAB */}
          {activeTab === "transactions" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">
                  All Entries • {formatMonthLabel(monthYear)}
                </h2>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-56">
                    <Search
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="text"
                      placeholder="Search note or category..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-xs text-white outline-hidden focus:border-emerald-500"
                    />
                  </div>
                  <select
                    value={filterType}
                    onChange={(e) =>
                      setFilterType(
                        e.target.value as "all" | "expense" | "income"
                      )
                    }
                    className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white outline-hidden"
                  >
                    <option value="all">All</option>
                    <option value="expense">Expenses</option>
                    <option value="income">Income</option>
                  </select>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
                {filteredTransactions.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    No matching transactions found.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/70">
                    {filteredTransactions.map((tx) => {
                      const cat = categoryMap.get(tx.category_id);
                      return (
                        <div
                          key={tx.id}
                          className="py-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CategoryIcon
                              name={cat?.icon ?? "Wallet"}
                              color={cat?.color ?? "#10b981"}
                              size={18}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-white truncate">
                                  {tx.note || cat?.name || "Entry"}
                                </p>
                                {tx.recurring_rule_id && (
                                  <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-emerald-300">
                                    Auto
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-400">
                                {cat?.name} •{" "}
                                {formatReadableDate(tx.transaction_date)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-sm font-bold mr-2 ${
                                tx.type === "income"
                                  ? "text-emerald-400"
                                  : "text-slate-100"
                              }`}
                            >
                              {tx.type === "income" ? "+" : "-"}
                              {formatINR(Number(tx.amount))}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditEntry(tx)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                              title="Edit"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDeleteTx(tx.id)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition"
                              title="Delete"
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
            </div>
          )}

          {/* BUDGETS TAB */}
          {activeTab === "budgets" && (
            <BudgetsView
              monthYear={monthYear}
              budgets={budgets}
              categories={categories}
              transactions={transactions}
            />
          )}

          {/* ANALYTICS TAB */}
          {activeTab === "analytics" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Spending Analytics • {formatMonthLabel(monthYear)}
                </h2>
                <p className="text-xs text-slate-400">
                  Visual breakdown of category shares, 6-month trend, and daily
                  spend velocity
                </p>
              </div>
              <AnalyticsCharts
                monthYear={monthYear}
                transactions={transactions}
                categories={categories}
                history={history}
              />
            </div>
          )}

          {/* RECURRING BILLS TAB */}
          {activeTab === "recurring" && (
            <RecurringView rules={recurringRules} categories={categories} />
          )}

          {/* CUSTOM CATEGORIES TAB */}
          {activeTab === "categories" && (
            <CategoriesView categories={categories} />
          )}
        </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION + FLOATING '+' QUICK LOG FAB */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-800 bg-slate-900/95 backdrop-blur-md px-2 py-1.5">
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`flex flex-col items-center py-1 text-[10px] font-medium ${
              activeTab === "overview" ? "text-emerald-400" : "text-slate-400"
            }`}
          >
            <LayoutDashboard size={19} />
            <span className="mt-0.5">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("transactions")}
            className={`flex flex-col items-center py-1 text-[10px] font-medium ${
              activeTab === "transactions"
                ? "text-emerald-400"
                : "text-slate-400"
            }`}
          >
            <ListOrdered size={19} />
            <span className="mt-0.5">Entries</span>
          </button>

          {/* Center Prominent '+' Quick Log Button */}
          <div className="flex justify-center -mt-6">
            <button
              type="button"
              onClick={openNewEntry}
              className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-xl shadow-emerald-500/30 flex items-center justify-center border-4 border-slate-950 active:scale-95 transition"
              aria-label="Quick Log Expense or Income"
            >
              <Plus size={26} strokeWidth={2.8} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("budgets")}
            className={`flex flex-col items-center py-1 text-[10px] font-medium ${
              activeTab === "budgets" ? "text-emerald-400" : "text-slate-400"
            }`}
          >
            <Target size={19} />
            <span className="mt-0.5">Budgets</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`flex flex-col items-center py-1 text-[10px] font-medium ${
              activeTab === "analytics" ? "text-emerald-400" : "text-slate-400"
            }`}
          >
            <PieChart size={19} />
            <span className="mt-0.5">Charts</span>
          </button>
        </div>
      </nav>

      {/* 3-TAP QUICK ADD / EDIT MODAL */}
      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        categories={categories}
        editingTransaction={editingTx}
      />
    </div>
  );
}
