// models/profile.model.ts

export interface UserProfile {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  organization_code: string | null;
  phone: string | null;
  branch_name: string | null;
  offices: unknown[];
  governorate: string | null;
  city: string | null;
  postal_code: string | null;
  account_status: string;
  avatar: string | null;
  avatar_url: string | null;
  email_verified_at: string | null;
  phone_verified_at: string | null;
  store: unknown | null;
  interface_type: string;
  role: string;
  role_label: string;
  roles: string[];
  permissions: string[];
}

export interface ProfileResponse {
  success: boolean;
  status: number;
  message: string;
  data: {
    user: UserProfile;
  };
}

export interface UpdateProfilePayload {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  branch_name: string | null;
  governorate: string | null;
  city: string | null;
  postal_code: string | null;
  avatar?: File;
}
