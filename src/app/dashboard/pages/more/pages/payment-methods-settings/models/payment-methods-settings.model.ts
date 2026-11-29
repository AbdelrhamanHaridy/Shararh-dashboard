export interface PaymentMethodConfig {
  key: string;
  label: string;
  value: string | number | null;
}

export interface PaymentMethodApiResponse {
  id: number;
  name: string;
  type: string;
  type_label: string;
  is_active: boolean | number | string;
  has_fees: boolean | number | string;
  fees_percentage: number | null;
  transactions_count: number;
  total_amount: number;
  total_fees: number;
  usage_percentage: number;
  processing_time: string | null;
  sort_order: number;
  icon: string | null;
  description: string;
  config: Record<string, unknown>;
  configs: PaymentMethodConfig[];
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface PaymentMethodsPeriod {
  month: number;
  year: number;
  period: string;
  label: string;
}

export interface PaymentMethodsStats {
  total_methods: number;
  active_methods: number;
  total_transactions: number;
  total_revenue: number;
  total_fees: number;
}

export interface PaymentMethodsApiFilters {
  period?: string;
  month?: number;
  year?: number;
  is_active?: boolean;
  search?: string;
}

export interface PaymentMethodsApiListResponse {
  success?: boolean;
  status: boolean | number;
  message: string;
  data: {
    period: PaymentMethodsPeriod;
    available_months: PaymentMethodsPeriod[];
    stats: PaymentMethodsStats;
    payment_methods: PaymentMethodApiResponse[];
  };
}

export interface PaymentMethod {
  id: number;
  type: string;
  name: string;
  time: string;
  data?: Array<{ name: string; value: string | number }>;
  isActive?: boolean;
  hasFees?: boolean;
  feesPercentage?: number | null;
  transactionsCount?: number;
  totalAmount?: number;
  totalFees?: number;
  usagePercentage?: number;
  apiData?: PaymentMethodApiResponse;
}

export interface PaymentMethodUpdatePayload {
  name: string;
  type: string;
  is_active: boolean;
  has_fees: boolean;
  fees_percentage: number | null;
  sort_order: number;
  icon: string | null;
  description: string;
  config: Record<string, unknown>;
}
