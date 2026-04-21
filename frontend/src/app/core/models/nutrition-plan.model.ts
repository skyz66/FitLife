export type NutritionGoal = 'lose_weight' | 'maintain' | 'gain_muscle';
export type NutritionActivityLevel = 'low' | 'moderate' | 'high';
export type NutritionSex = 'male' | 'female';

export interface AiNutritionGenerationPayload {
  userId: number;
  age: number;
  sex: NutritionSex;
  height: number;
  weight: number;
  goal: NutritionGoal;
  activityLevel: NutritionActivityLevel;
  allergies: string[];
  mealsPerDay: number;
  takesCreatine: boolean;
}

export interface Meal {
  id: number;
  name: string;
  category: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  portion?: string;
  description?: string;
}

export interface DietDay {
  date: string;
  totalCalories: number;
  meals: Meal[];
  notes?: string;
}

export interface DietPlan {
  id: number;
  userId: number;
  title: string;
  goal: NutritionGoal;
  calorieNeeds: number;
  mealsPerDay: number;
  allergies: string[];
  days: DietDay[];
  createdAt: string;
  notes?: string;
}

export interface NutritionGenerateRequestDto {
  goal?: NutritionGoal;
  meals_per_day?: number;
  allergies?: string[];
  activity_level?: NutritionActivityLevel;
  age?: number;
  sex?: NutritionSex;
  height?: number;
  weight?: number;
  takes_creatine: boolean;
}

export interface BackendNutritionMealDto {
  id: number;
  nutrition_day_id: number;
  name: string;
  meal_type: Meal['category'];
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  instructions?: string | null;
}

export interface BackendNutritionDayDto {
  id: number;
  plan_id: number;
  day_date: string;
  notes?: string | null;
  meals: BackendNutritionMealDto[];
}

export interface BackendNutritionPlanDto {
  id: number;
  user_id: number;
  title: string;
  daily_calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  status: 'active' | 'archived';
  generated_by: string;
  created_at: string;
  updated_at?: string;
  days: BackendNutritionDayDto[];
}
