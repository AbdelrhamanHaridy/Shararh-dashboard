export interface SuggestedTask {
  id: number;
  title_ar: string;
  title_en: string;
  description_ar: string | null;
  description_en: string | null;
  category: string;
  is_active: boolean;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface SuggestedTasksData {
  tasks: SuggestedTask[];
  total_tasks_count: number;
  completed_tasks_count: number;
}

export interface SuggestedTasksResponse {
  success: boolean;
  status: number;
  message: string;
  data: SuggestedTasksData;
}
