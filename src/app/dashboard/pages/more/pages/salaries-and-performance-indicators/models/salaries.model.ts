// models/salaries.model.ts

export type SalaryStatus = 'not_calculated' | 'ready' | 'paid';
export type SalaryItemType = 'bonus' | 'deduction';
export type PaymentMethod = 'cash' | 'wallet' | 'bank' | 'debt_account';

export const ROLE_LABELS: Record<string, string> = {
  customer_service: 'خدمة عملاء',
  sales: 'مبيعات',
  technical_support: 'دعم فني',
  cashier: 'كاشير',
};

export function roleLabel(role?: string | null): string {
  return (role && ROLE_LABELS[role]) || role || '';
}

// ---------- List page (GET /admin/salaries) ----------

export interface SalaryPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface SalaryStats {
  baseSalaries: number;
  incentives: number;
  bonuses: number;
  deductions: number;
  netSalaries: number;
}

export interface SalaryEmployeeRow {
  id: number; // salary id, used for /salaries/{id}/...
  userId: number;
  name: string;
  roleLabel: string;
  avatarUrl: string | null;
  points: number;
  status: SalaryStatus;
  baseSalary: number;
  incentives: number;
  bonuses: number;
  deductions: number;
  finalSalary: number;
}

export interface SalariesListResult {
  stats: SalaryStats;
  employees: SalaryEmployeeRow[];
  pagination: SalaryPagination;
}

export interface SalariesFilters {
  month: number;
  year: number;
  page: number;
  per_page: number;
  search?: string;
  role?: string;
}

// ---------- Details (GET /admin/salaries/{id}) ----------

export interface SalaryLineItem {
  id?: number;
  type?: string;
  amount: number;
  description?: string | null;
  label?: string | null;
  title?: string | null;
  name?: string | null;
  date?: string | null;
  created_at?: string | null;
}

export interface DebtTransaction {
  id?: number;
  type?: string;
  source?: string;
  amount: number;
  description?: string | null;
  date?: string | null;
  created_at?: string | null;
}

export interface SalaryPerformance {
  working_hours: number;
  number_of_shifts: number;
  number_of_sessions: number;
  number_of_errors: number;
  profits_generated: number;
  times_of_cash_shortages: number;
  total_collected: number;
  number_of_collections: number;
  total_points: number;
  communications_count: number;
  complaints_count: number;
  subscriptions_count: number;
}

export interface SalaryIncentive {
  code: string;
  amount: number;
}

export interface AdminSalaryDetail {
  salary: {
    id: number;
    user_id: number;
    store_id: number | null;
    month: number;
    year: number;
    status: SalaryStatus;
    base_salary: number;
    profit: number;
    percentage: number;
    performance_count: number;
    incentives_total: number;
    bonuses_total: number;
    deductions_total: number;
    debt_deduction: number;
    total_deductions: number;
    final_salary: number;
    payment_method: PaymentMethod | null;
    payment_notes: string | null;
    calculated_at: string | null;
    paid_at: string | null;
    created_at: string;
  };
  employee: {
    id: number;
    full_name: string;
    role: string;
    points: number;
  };
  technical_work_data: {
    number_of_shifts: number;
    total_working_hours: number;
    average_shift_hours: number;
  };
  entitlements: {
    base_salary: number;
    incentives_total: number;
    items: SalaryLineItem[];
  };
  bonuses_and_deductions: {
    bonuses_total: number;
    deductions_total: number;
    bonuses: SalaryLineItem[];
    deductions: SalaryLineItem[];
  };
  debt_and_expenses: {
    has_linked_customer: boolean;
    linked_customer_id: number | null;
    debt_balance: number;
    debt_deduction: number;
    total_transactions_count: number;
    total_transactions_amount: number;
    transactions: DebtTransaction[];
  };
  salary_setting: {
    salary_type: string;
    base_salary: number;
    incentive_enabled: boolean;
    incentive_type: string;
    working_hours: number;
    working_days: number;
  };
  incentives: SalaryIncentive[];
  performance: SalaryPerformance;
}

export interface AddSalaryItemPayload {
  type: SalaryItemType;
  amount: number;
  description: string;
}

export interface PaySalaryPayload {
  payment_method: PaymentMethod;
  notes?: string;
}