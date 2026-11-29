export interface CouponListResponse {
  success: boolean;
  status: number;
  message: string;
  data: Coupon[];
  pagination: Pagination;
}

export interface Coupon {
  id: number;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_type_label: string;
  discount_value: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  target_type: string;
  target_type_label: string;
  starts_at: string;
  expires_at: string | null;
  status: string;
  status_label: string;
  is_date_expired: boolean;
  is_effectively_active: boolean;
  created_by: number;
  assigned_to: number | null;
  creator: Creator;
  responsible: CouponResponsibleSummary | null;
  applicable_plans: Array<{ id: number; name: string }>;
  latest_usage_at?: string | null;
  last_used_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CouponResponsibleSummary {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
}

export interface CouponResponsible {
  id: number;
  name: string;
  full_name: string;
  email: string;
  role: string;
  role_label: string;
  is_system_admin: boolean;
}

export interface CouponResponsiblesResponse {
  success: boolean;
  status: number;
  message: string;
  data: {
    responsibles: CouponResponsible[];
  };
}

export interface Creator {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
}

export interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
  has_more_pages: boolean;
}

export interface CouponStats {
  total_coupons: number;
  total_usage_count: number;
  total_discount_amount: number;
  active_coupons_count: number;
  formatted: {
    total_discount_amount: string;
    total_usage_count: string;
    total_coupons: string;
    active_coupons_count: string;
  };
}

export interface CouponStatsResponse {
  success: boolean;
  status: number;
  message: string;
  data: CouponStats;
}

export type CouponDiscountType = 'percentage' | 'fixed';
export type CouponTargetType = 'all' | 'specific_plans' | 'specific_users';
export type CouponStatus = 'active' | 'inactive';

export interface CouponPayload {
  code: string;
  title: string;
  description: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  max_discount_amount: number | null;
  usage_limit: number;
  target_type: CouponTargetType;
  starts_at: string;
  expires_at: string;
  status: CouponStatus;
  plan_ids: number[];
  user_ids: number[];
}

export interface CouponResponse {
  success: boolean;
  status: number;
  message: string;
  data: any;
}

export interface SelectOption {
  label: string;
  value: number;
}

export interface CouponCreator {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
}

export interface CouponAnalytics {
  usage_count: number;
  total_discount_given: number;
  latest_usage_at: string | null;
  conversion_rate: number;
}

export interface CouponPlanRef {
  id: number;
  name: string;
}

export interface CouponUserRef {
  id: number;
  full_name?: string;
  name?: string;
}

export interface CouponDetail {
  id: number;
  code: string;
  title: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_type_label: string;
  discount_value: number;
  max_discount_amount: number | null;
  usage_limit: number;
  used_count: number;
  target_type: string;
  target_type_label: string;
  starts_at: string;
  expires_at: string;
  status: string;
  status_label: string;
  is_date_expired: boolean;
  is_effectively_active: boolean;
  created_by: number;
  creator: CouponCreator;
  applicable_plans: CouponPlanRef[];
  target_users: CouponUserRef[];
  created_at: string;
  updated_at: string;
  analytics: CouponAnalytics;
}

export interface CouponDetailResponse {
  success: boolean;
  status: number;
  message: string;
  data: {
    coupon: CouponDetail;
  };
}
