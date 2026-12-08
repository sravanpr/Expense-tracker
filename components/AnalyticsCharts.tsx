"use client";

import { useMemo, useState } from "react";
import type { Category, MonthlyHistoryPoint, Transaction } from "@/lib/types";
import {
  formatCompactINR,
  formatINR,
  getMonthDateBounds,
} from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";

interface AnalyticsChartsProps {
  monthYear: string;
  transactions: Transaction[];
  categories: Category[];
  history: MonthlyHistoryPoint[];
}

export function AnalyticsCharts({
  monthYear,
  transactions,
  categories,
  history,
}: AnalyticsChartsProps) {
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  // 1. Category Expense Breakdown
  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    let grandTotal = 0;

    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      const amt = Number(tx.amount);
      totals.set(tx.category_id, (totals.get(tx.category_id) ?? 0) + amt);
      grandTotal += amt;
    }

    const items = Array.from(totals.entries())
      .map(([catId, amount]) => {
        const cat = categoryMap.get(catId);
        return {
          id: catId,
          name: cat?.name ?? "Other",
          color: cat?.color ?? "#64748b",
          icon: cat?.icon ?? "Wallet",
          amount,
          pct: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    return { items, grandTotal };
  }, [transactions, categoryMap]);

  // 2. Daily Expense Series across the selected month
  const dailySeries = useMemo(() => {
    const { daysInMonth } = getMonthDateBounds(monthYear);
    const buckets = Array.from({ length: daysInMonth }, (_, idx) => ({
      day: idx + 1,
      expense: 0,
      income: 0,
    }));

    for (const tx of transactions) {
      const dayNum = Number(tx.transaction_date.slice(8, 10));
      if (dayNum >= 1 && dayNum <= daysInMonth) {
        if (tx.type === "expense") {
          buckets[dayNum - 1].expense += Number(tx.amount);
        } else {
          buckets[dayNum - 1].income += Number(tx.amount);
        }
      }
    }

    const maxExpense = Math.max(...buckets.map((b) => b.expense), 1);
    return { buckets, maxExpense, daysInMonth };
  }, [transactions, monthYear]);

  // SVG Donut Geometry
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  const activeSlice = categoryBreakdown.items.find(
    (i) => i.id === hoveredCatId
  );

  const maxHistoryVal = Math.max(
    ...history.flatMap((h) => [h.income, h.expense]),
    1
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* DONUT CHART: SPENDING BY CATEGORY */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white">
                Spending by Category
              </h3>
              <p className="text-xs text-slate-400">
                Hover or tap a category slice to inspect
              </p>
            </div>
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-slate-500">
              No expenses logged in this month yet.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 200 200"
                  className="w-full h-full -rotate-90 transform"
                >
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="transparent"
                    stroke="#1e293b"
                    strokeWidth="24"
                  />
                  {categoryBreakdown.items.map((item) => {
                    const dashLength = (item.pct / 100) * circumference;
                    const dashOffset = -(cumulativePct / 100) * circumference;
                    cumulativePct += item.pct;
                    const isHovered = hoveredCatId === item.id;

                    return (
                      <circle
                        key={item.id}
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="transparent"
                        stroke={item.color}
                        strokeWidth={isHovered ? 29 : 24}
                        strokeDasharray={`${dashLength} ${circumference}`}
                        strokeDashoffset={dashOffset}
                        className="transition-all duration-200 cursor-pointer"
                        onMouseEnter={() => setHoveredCatId(item.id)}
                        onMouseLeave={() => setHoveredCatId(null)}
                        onClick={() =>
                          setHoveredCatId(isHovered ? null : item.id)
                        }
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
                  <span className="text-[11px] font-medium text-slate-400 line-clamp-1">
                    {activeSlice ? activeSlice.name : "Total Spent"}
                  </span>
                  <span className="text-base font-bold text-white mt-0.5">
                    {formatINR(
                      activeSlice
                        ? activeSlice.amount
                        : categoryBreakdown.grandTotal
                    )}
                  </span>
                  {activeSlice && (
                    <span className="text-[11px] font-semibold text-emerald-400">
                      {activeSlice.pct.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>

              <div className="w-full space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {categoryBreakdown.items.map((item) => (
                  <div
                    key={item.id}
                    onMouseEnter={() => setHoveredCatId(item.id)}
                    onMouseLeave={() => setHoveredCatId(null)}
                    className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 transition cursor-pointer ${
                      hoveredCatId === item.id
                        ? "bg-slate-800/90"
                        : "hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CategoryIcon
                        name={item.icon}
                        color={item.color}
                        size={14}
                      />
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {item.name}
                      </span>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <span className="text-xs font-semibold text-white block">
                        {formatINR(item.amount)}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {item.pct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 6-MONTH INCOME VS EXPENSE TREND */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white">
                6-Month Cashflow Trend
              </h3>
              <p className="text-xs text-slate-400">
                Monthly Income vs Expense comparison
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                Expense
              </span>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 pt-6 border-b border-slate-800 pb-2">
            {history.map((pt) => {
              const incHeight = Math.max(
                (pt.income / maxHistoryVal) * 100,
                pt.income > 0 ? 4 : 0
              );
              const expHeight = Math.max(
                (pt.expense / maxHistoryVal) * 100,
                pt.expense > 0 ? 4 : 0
              );
              const isSelected = pt.month_year === monthYear;

              return (
                <div
                  key={pt.month_year}
                  className="flex-1 flex flex-col items-center h-full justify-end group relative"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition pointer-events-none absolute -top-6 z-10 whitespace-nowrap rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-[10px] text-slate-200 shadow-lg">
                    +{formatCompactINR(pt.income)} / -
                    {formatCompactINR(pt.expense)}
                  </div>
                  <div className="w-full flex items-end justify-center gap-1 sm:gap-1.5 h-full">
                    <div
                      className="w-2.5 sm:w-3.5 rounded-t-md bg-emerald-400/90 transition-all"
                      style={{ height: `${incHeight}%` }}
                    />
                    <div
                      className="w-2.5 sm:w-3.5 rounded-t-md bg-rose-400/90 transition-all"
                      style={{ height: `${expHeight}%` }}
                    />
                  </div>
                  <span
                    className={`mt-2 text-[11px] font-medium ${
                      isSelected ? "text-emerald-300 font-bold" : "text-slate-400"
                    }`}
                  >
                    {pt.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* DAILY SPENDING BAR CHART */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-white">
              Daily Spending Pace
            </h3>
            <p className="text-xs text-slate-400">
              Day-by-day outflow across all {dailySeries.daysInMonth} days of
              the month
            </p>
          </div>
          {hoveredDay !== null && (
            <div className="rounded-xl bg-slate-800 px-3 py-1 text-xs text-slate-200">
              Day {hoveredDay}:{" "}
              <strong className="text-rose-300">
                {formatINR(dailySeries.buckets[hoveredDay - 1]?.expense ?? 0)}
              </strong>
            </div>
          )}
        </div>

        <div className="h-40 flex items-end gap-1 sm:gap-1.5 pt-4 border-b border-slate-800 pb-2">
          {dailySeries.buckets.map((b) => {
            const pct =
              b.expense > 0
                ? Math.max((b.expense / dailySeries.maxExpense) * 100, 6)
                : 0;
            const active = hoveredDay === b.day;
            return (
              <div
                key={b.day}
                onMouseEnter={() => setHoveredDay(b.day)}
                onMouseLeave={() => setHoveredDay(null)}
                onClick={() => setHoveredDay(active ? null : b.day)}
                className="flex-1 h-full flex flex-col justify-end items-center cursor-pointer"
              >
                <div
                  className={`w-full rounded-t-sm transition-all ${
                    b.expense === 0
                      ? "bg-slate-800/40 h-1"
                      : active
                      ? "bg-emerald-400"
                      : "bg-rose-400/80 hover:bg-rose-300"
                  }`}
                  style={b.expense > 0 ? { height: `${pct}%` } : undefined}
                />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] text-slate-500 mt-1.5">
          <span>Day 1</span>
          <span>Day 10</span>
          <span>Day 20</span>
          <span>Day {dailySeries.daysInMonth}</span>
        </div>
      </div>
    </div>
  );
}
