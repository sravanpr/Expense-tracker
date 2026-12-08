export type EntryType = "expense" | "income";
export type FrequencyType = "daily" | "weekly" | "monthly" | "yearly";

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: EntryType;
  icon: string;
  color: string;
  is_archived: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  type: EntryType;
  transaction_date: string; // YYYY-MM-DD
  note: string | null;
  recurring_rule_id: string | null;
  created_at: string;
  category?: Category;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string | null; // null = overall monthly budget
  month_year: string; // YYYY-MM
  limit_amount: number;
  created_at: string;
}

export interface RecurringRule {
  id: string;
  user_id: string;
  category_id: string;
  title: string;
  amount: number;
  type: EntryType;
  frequency: FrequencyType;
  next_run_date: string; // YYYY-MM-DD
  is_active: boolean;
  created_at: string;
}

export interface MonthlyHistoryPoint {
  month_year: string;
  label: string;
  income: number;
  expense: number;
}
