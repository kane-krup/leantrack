export interface Goals {
  id: string;
  daily_calories: number;
  daily_protein: number;
  daily_sodium: number;
  updated_at?: string;
}

export interface MealLog {
  id: string;
  log_date: string; // YYYY-MM-DD
  food_name: string;
  calories: number;
  protein: number;
  sodium: number;
  note?: string | null;
  created_at: string;
}

export interface NewMealLog {
  log_date?: string;
  food_name: string;
  calories: number;
  protein: number;
  sodium: number;
  note?: string;
}

export interface AnalyzedFoodResult {
  name: string;
  calories: number;
  protein: number;
  sodium: number;
  note: string;
}

export interface DailySummary {
  date: string; // YYYY-MM-DD
  calories: number;
  protein: number;
  sodium: number;
  meals: MealLog[];
  isCalorieOk: boolean;
  isSodiumOk: boolean;
  isOnTrack: boolean;
}
