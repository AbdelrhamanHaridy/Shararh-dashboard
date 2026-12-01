export type SalaryStatus = 'not_calculated' | 'ready' | 'paid';
export type SalaryPaymentMethod = 'cash' | 'wallet' | 'bank' | 'debt_account';
export type SalaryItemType = 'bonus' | 'deduction';

export interface SalaryApiResponse<T> {
  status?: boolean | number;
  success?: boolean;
  message?: string;
  data: T;
}

export interface SalaryActionResponse<T = unknown> {
  status?: boolean | number;
  success?: boolean;
  message?: string;
  data?: T;
}

export interface SalariesQueryParams {
  month?: number;
  year?: number;
  search?: string;
  role?: string;
  page?: number;
  per_page?: number;
}

export interface SalaryStats {
  baseSalaries: number;
  incentives: number;
  bonuses: number;
  deductions: number;
  netSalaries: number;
}

export interface SalaryApiStats {
  total_base_salaries?: number;
  total_base_salary?: number;
  total_incentives?: number;
  incentives_total?: number;
  total_bonuses?: number;
  bonuses_total?: number;
  total_deductions?: number;
  deductions_total?: number;
  net_salaries?: number;
  total_net_salaries?: number;
  total_net_pay?: number;
}

export interface SalaryListSalaryRecord {
  id: number;
  user_id: number;
  status: SalaryStatus;
  base_salary: number;
  incentives_total: number;
  bonuses_total: number;
  deductions_total: number;
  final_salary: number;
}

export interface SalaryListEmployee {
  id: number;
  salary_id?: number;
  user_id?: number;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  name?: string;
  email?: string | null;
  phone?: string | null;
  role?: string | null;
  role_label?: string | null;
  avatar?: string | null;
  avatar_url?: string | null;
  points?: number;
  status?: SalaryStatus;
  base_salary?: number;
  incentives_total?: number;
  bonuses_total?: number;
  deductions_total?: number;
  final_salary?: number;
  salary?: SalaryListSalaryRecord;
  roles?: string[];
  employee?: {
    id?: number;
    full_name?: string;
    name?: string;
    role?: string;
    role_label?: string;
    points?: number;
    avatar?: string | null;
  };
  user?: {
    id?: number;
    full_name?: string;
    name?: string;
    role?: string;
    role_label?: string;
    points?: number;
    avatar?: string | null;
  };
}

export interface SalaryEmployeeRow {
  id: number;
  userId: number;
  name: string;
  roleLabel: string;
  points: number;
  avatarUrl?: string | null;
  status: SalaryStatus;
  baseSalary: number;
  incentives: number;
  bonuses: number;
  deductions: number;
  finalSalary: number;
}

export interface SalaryPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
  has_more_pages?: boolean;
}

export interface SalaryListData {
  stats: SalaryApiStats;
  employees: SalaryListEmployee[];
  pagination: SalaryPagination;
}

export type SalaryListResponse = SalaryApiResponse<SalaryListData> | SalaryListData;

export interface SalaryRecord {
  id: number;
  user_id: number;
  month: number;
  year: number;
  status: SalaryStatus;
  base_salary: number;
  incentives_total: number;
  bonuses_total: number;
  deductions_total: number;
  debt_deduction: number;
  total_deductions: number;
  final_salary: number;
  payment_method: SalaryPaymentMethod | null;
  payment_notes: string | null;
  calculated_at: string | null;
  paid_at: string | null;
}

export interface SalaryEmployee {
  id: number;
  full_name: string;
  role: string;
  points: number;
}

export interface SalaryWorkData {
  number_of_shifts: number;
  total_working_hours: number;
  average_shift_hours: number;
}

export interface SalaryItem {
  id: number;
  type: SalaryItemType;
  amount: number;
  description: string;
  created_at?: string;
}

export interface SalaryEntitlementItem {
  id?: number;
  name?: string;
  description?: string;
  amount: number;
  type?: string;
}

export interface SalaryEntitlements {
  base_salary: number;
  incentives_total: number;
  items: SalaryEntitlementItem[];
}

export interface SalaryBonusesAndDeductions {
  bonuses_total: number;
  deductions_total: number;
  bonuses: SalaryItem[];
  deductions: SalaryItem[];
}

export interface SalaryDebtTransaction {
  id: number;
  type: string;
  amount: number;
  description?: string | null;
  created_at?: string;
}

export interface SalaryDebtAndExpenses {
  has_linked_customer: boolean;
  linked_customer_id: number | null;
  debt_balance: number;
  debt_deduction: number;
  total_transactions_count: number;
  total_transactions_amount: number;
  transactions: SalaryDebtTransaction[];
}

export interface SalaryDetailData {
  salary: SalaryRecord;
  employee: SalaryEmployee;
  technical_work_data: SalaryWorkData;
  entitlements: SalaryEntitlements;
  bonuses_and_deductions: SalaryBonusesAndDeductions;
  debt_and_expenses: SalaryDebtAndExpenses;
}

export type SalaryDetailResponse = SalaryApiResponse<SalaryDetailData>;

export interface CreateSalaryItemPayload {
  type: SalaryItemType;
  amount: number;
  description: string;
}

export interface PaySalaryPayload {
  payment_method: SalaryPaymentMethod;
  notes?: string;
}

export interface EmployeeSalarySettings {
  salary_type: string;
  base_salary: number;
  percentage: number;
  incentive_enabled: boolean;
  incentive_type: string;
  max_debt_deduction_percentage: number;
  working_hours: number;
  working_days: number;
}

export type EmployeeSalarySettingsResponse = SalaryApiResponse<EmployeeSalarySettings>;
export type EmployeeSalarySettingsPayload = EmployeeSalarySettings;

export interface SalaryIncentive {
  id: number;
  [key: string]: unknown;
}

export interface SalaryIncentivePayload {
  [key: string]: unknown;
}

export type SalaryIncentivesResponse = SalaryApiResponse<SalaryIncentive[]>;
export type SalaryIncentiveResponse = SalaryApiResponse<SalaryIncentive>;
