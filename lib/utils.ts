import type { FrequencyType } from "./types";

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const INR_COMPACT_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatINR(amount: number): string {
  return INR_FORMATTER.format(Number.isFinite(amount) ? amount : 0);
}

export function formatCompactINR(amount: number): string {
  return INR_COMPACT_FORMATTER.format(Number.isFinite(amount) ? amount : 0);
}

/**
 * Returns today's date string in YYYY-MM-DD in Asia/Kolkata (IST) so midnight local spends
 * don't accidentally bucket into the previous UTC day.
 */
export function getTodayDateString(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthYear(): string {
  return getTodayDateString().slice(0, 7);
}

export function isValidMonthYear(val?: string): val is string {
  return Boolean(val && /^[0-9]{4}-[0-9]{2}$/.test(val));
}

export function shiftMonthYear(monthYear: string, deltaMonths: number): string {
  const [yStr, mStr] = monthYear.split("-");
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1 + deltaMonths;
  const target = new Date(Date.UTC(year, monthIndex, 1));
  const yy = target.getUTCFullYear();
  const mm = String(target.getUTCMonth() + 1).padStart(2, "0");
  return `${yy}-${mm}`;
}

export function getMonthDateBounds(monthYear: string): {
  startDate: string;
  endDate: string;
  daysInMonth: number;
} {
  const [yStr, mStr] = monthYear.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    startDate: `${monthYear}-01`,
    endDate: `${monthYear}-${String(lastDay).padStart(2, "0")}`,
    daysInMonth: lastDay,
  };
}

export function formatMonthLabel(monthYear: string): string {
  const [yStr, mStr] = monthYear.split("-");
  const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, 1));
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function formatShortMonthLabel(monthYear: string): string {
  const [yStr, mStr] = monthYear.split("-");
  const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, 1));
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

/**
 * Advances a YYYY-MM-DD date cleanly without timezone drift or month-end overflow bugs.
 */
export function advanceDateByFrequency(
  dateStr: string,
  frequency: FrequencyType
): string {
  const [y, m, d] = dateStr.split("-").map(Number);

  if (frequency === "daily") {
    const dt = new Date(Date.UTC(y, m - 1, d + 1));
    return dt.toISOString().slice(0, 10);
  }

  if (frequency === "weekly") {
    const dt = new Date(Date.UTC(y, m - 1, d + 7));
    return dt.toISOString().slice(0, 10);
  }

  if (frequency === "monthly") {
    const targetYear = m === 12 ? y + 1 : y;
    const targetMonth = m === 12 ? 1 : m + 1;
    const maxDay = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
    const clampedDay = Math.min(d, maxDay);
    return `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(
      clampedDay
    ).padStart(2, "0")}`;
  }

  // yearly
  const targetYear = y + 1;
  const maxDay = new Date(Date.UTC(targetYear, m, 0)).getUTCDate();
  const clampedDay = Math.min(d, maxDay);
  return `${targetYear}-${String(m).padStart(2, "0")}-${String(
    clampedDay
  ).padStart(2, "0")}`;
}
