import { supabase, isSupabaseConfigured } from "./supabase";
import { Goals, MealLog, NewMealLog, DailySummary } from "./types";
import { DEFAULT_GOALS, generateMockMeals } from "./mock-data";
import { getLocalDateString, getLastNDates } from "./date";

const GOALS_KEY = "lean_tracker_goals_v1";
const MEALS_KEY = "lean_tracker_meals_v1";

function readLocalGoals(): Goals {
  if (typeof window === "undefined") return DEFAULT_GOALS;
  try {
    const raw = window.localStorage.getItem(GOALS_KEY);
    if (!raw) return DEFAULT_GOALS;
    return JSON.parse(raw) as Goals;
  } catch {
    return DEFAULT_GOALS;
  }
}

function writeLocalGoals(goals: Goals): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
}

function readLocalMeals(): MealLog[] {
  if (typeof window === "undefined") return generateMockMeals();
  try {
    const raw = window.localStorage.getItem(MEALS_KEY);
    if (!raw) {
      const seed = generateMockMeals();
      window.localStorage.setItem(MEALS_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as MealLog[];
  } catch {
    return generateMockMeals();
  }
}

function writeLocalMeals(meals: MealLog[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MEALS_KEY, JSON.stringify(meals));
}

export async function fetchGoals(): Promise<Goals> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("goals")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      return {
        id: data.id,
        daily_calories: Number(data.daily_calories),
        daily_protein: Number(data.daily_protein),
        daily_sodium: Number(data.daily_sodium),
        updated_at: data.updated_at,
      };
    }

    // ถ้ายังไม่มีแถวในตาราง goals ให้สร้างแถวเริ่มต้น
    if (!error && !data) {
      const { data: inserted } = await supabase
        .from("goals")
        .insert({
          daily_calories: DEFAULT_GOALS.daily_calories,
          daily_protein: DEFAULT_GOALS.daily_protein,
          daily_sodium: DEFAULT_GOALS.daily_sodium,
        })
        .select("*")
        .single();
      if (inserted) return inserted as Goals;
    }
  }
  return readLocalGoals();
}

export async function updateGoals(
  goals: Pick<Goals, "daily_calories" | "daily_protein" | "daily_sodium"> & { id?: string }
): Promise<Goals> {
  if (isSupabaseConfigured && supabase) {
    if (goals.id && !goals.id.startsWith("demo-")) {
      const { data, error } = await supabase
        .from("goals")
        .update({
          daily_calories: Math.round(goals.daily_calories),
          daily_protein: Math.round(goals.daily_protein),
          daily_sodium: Math.round(goals.daily_sodium),
        })
        .eq("id", goals.id)
        .select("*")
        .single();

      if (!error && data) return data as Goals;
    } else {
      const { data, error } = await supabase
        .from("goals")
        .insert({
          daily_calories: Math.round(goals.daily_calories),
          daily_protein: Math.round(goals.daily_protein),
          daily_sodium: Math.round(goals.daily_sodium),
        })
        .select("*")
        .single();

      if (!error && data) return data as Goals;
    }
  }

  const next: Goals = {
    id: goals.id || "demo-goals-1",
    daily_calories: Math.round(goals.daily_calories),
    daily_protein: Math.round(goals.daily_protein),
    daily_sodium: Math.round(goals.daily_sodium),
    updated_at: new Date().toISOString(),
  };
  writeLocalGoals(next);
  return next;
}

export async function fetchMealsByDate(dateStr: string = getLocalDateString()): Promise<MealLog[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("meal_logs")
      .select("*")
      .eq("log_date", dateStr)
      .order("created_at", { ascending: false });

    if (!error && data) {
      return data.map((row) => ({
        ...row,
        calories: Number(row.calories),
        protein: Number(row.protein),
        sodium: Number(row.sodium),
      })) as MealLog[];
    }
  }

  const all = readLocalMeals();
  return all
    .filter((m) => m.log_date === dateStr)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function fetchMealsInRange(days: number): Promise<MealLog[]> {
  const dates = getLastNDates(days);
  const startDate = dates[0];
  const endDate = dates[dates.length - 1];

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("meal_logs")
      .select("*")
      .gte("log_date", startDate)
      .lte("log_date", endDate)
      .order("created_at", { ascending: false });

    if (!error && data) {
      return data.map((row) => ({
        ...row,
        calories: Number(row.calories),
        protein: Number(row.protein),
        sodium: Number(row.sodium),
      })) as MealLog[];
    }
  }

  const all = readLocalMeals();
  return all
    .filter((m) => m.log_date >= startDate && m.log_date <= endDate)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function addMealLog(input: NewMealLog): Promise<MealLog> {
  const logDate = input.log_date || getLocalDateString();
  const payload = {
    log_date: logDate,
    food_name: input.food_name.trim(),
    calories: Math.max(0, Math.round(Number(input.calories) || 0)),
    protein: Math.max(0, Math.round((Number(input.protein) || 0) * 10) / 10),
    sodium: Math.max(0, Math.round(Number(input.sodium) || 0)),
    note: input.note?.trim() || null,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("meal_logs")
      .insert(payload)
      .select("*")
      .single();

    if (!error && data) {
      return {
        ...data,
        calories: Number(data.calories),
        protein: Number(data.protein),
        sodium: Number(data.sodium),
      } as MealLog;
    }
  }

  const newItem: MealLog = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...payload,
    created_at: new Date().toISOString(),
  };
  const all = readLocalMeals();
  writeLocalMeals([newItem, ...all]);
  return newItem;
}

export async function deleteMealLog(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase && !id.startsWith("local-") && !id.startsWith("mock-")) {
    await supabase.from("meal_logs").delete().eq("id", id);
    return;
  }
  const all = readLocalMeals();
  writeLocalMeals(all.filter((m) => m.id !== id));
}

export function buildDailySummaries(
  meals: MealLog[],
  goals: Goals,
  days: number
): DailySummary[] {
  const dates = getLastNDates(days);
  const byDate = new Map<string, MealLog[]>();

  for (const date of dates) {
    byDate.set(date, []);
  }
  for (const meal of meals) {
    const list = byDate.get(meal.log_date);
    if (list) list.push(meal);
  }

  return dates.map((date) => {
    const dayMeals = (byDate.get(date) || []).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const calories = dayMeals.reduce((sum, m) => sum + m.calories, 0);
    const protein = Math.round(dayMeals.reduce((sum, m) => sum + m.protein, 0) * 10) / 10;
    const sodium = dayMeals.reduce((sum, m) => sum + m.sodium, 0);
    const hasMeals = dayMeals.length > 0;
    const isCalorieOk = hasMeals && calories <= goals.daily_calories;
    const isSodiumOk = hasMeals && sodium <= goals.daily_sodium;
    return {
      date,
      calories,
      protein,
      sodium,
      meals: dayMeals,
      isCalorieOk,
      isSodiumOk,
      isOnTrack: isCalorieOk && isSodiumOk,
    };
  });
}

export function calculateStreak(summaries: DailySummary[]): number {
  if (summaries.length === 0) return 0;
  // เรียงจากวันล่าสุดย้อนกลับไป
  const reversed = [...summaries].reverse();
  let streak = 0;

  for (let i = 0; i < reversed.length; i++) {
    const day = reversed[i];
    // ถ้าเป็นวันนี้และยังกินไม่เกินเป้า (หรือยังไม่เริ่มบันทึก) ให้ข้ามไปเช็กเมื่อวานเพื่อไม่ให้ Streak ขาดกลางวัน
    if (i === 0 && day.meals.length === 0) continue;
    if (day.isOnTrack) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}
