export type UserRole = 'user' | 'admin';
export type Goal = 'lose_weight' | 'maintain' | 'gain_muscle';
export type ActivityLevel = 'low' | 'moderate' | 'high';
export type Sex = 'male' | 'female' | 'other';

export interface ApiSuccessResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  age: number;
  sex: Sex;
  height: number;
  weight: number;
  goal: Goal;
  activityLevel: ActivityLevel;
  fullName?: string;
  joinedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  active?: boolean;
}

export interface BackendUserDto {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  age: number | null;
  sex: Sex | null;
  height: number | null;
  weight: number | null;
  goal: Goal | null;
  activity_level: ActivityLevel | null;
  created_at?: string;
  updated_at?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  age: number;
  sex: Sex;
  height: number;
  weight: number;
  goal: Goal;
  activityLevel: ActivityLevel;
}

export interface LoginResponseDto {
  token: string;
  user: BackendUserDto;
}

export interface RegisterRequestDto {
  full_name: string;
  email: string;
  password: string;
  age: number;
  sex: Sex;
  height: number;
  weight: number;
  goal: Goal;
  activity_level: ActivityLevel;
}

export interface ProfileUpdateRequestDto {
  full_name?: string;
  age?: number;
  sex?: Sex;
  height?: number;
  weight?: number;
  goal?: Goal;
  activity_level?: ActivityLevel;
}

export interface SportProgram {
  id: number;
  userId: number;
  bmi: number;
  goal: string;
  level: string;
  daysPerWeek: number;
  sessions: WorkoutSession[];
  createdAt: string;
}

export interface WorkoutSession {
  id: number;
  title: string;
  day: string;
  duration: number;
  status: 'pending' | 'done';
  exercises: Exercise[];
  type: string;
}

export interface Exercise {
  id: number;
  name: string;
  category: string;
  level: string;
  muscleGroup: string;
  description: string;
  reps?: number;
  sets?: number;
  duration?: number;
  restSeconds?: number;
  imageUrl?: string;
  equipment?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  isActive?: boolean;
}

export interface BackendExerciseDto {
  id: number;
  name: string;
  muscle_group: string | null;
  equipment: string | null;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  instructions: string | null;
  is_active: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface NutritionPlan {
  id: number;
  userId: number;
  calorieNeeds: number;
  goal: string;
  days: NutritionDay[];
  createdAt: string;
}

export interface NutritionDay {
  date: string;
  totalCalories: number;
  meals: Meal[];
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
  isActive?: boolean;
}

export interface BackendMealTemplateDto {
  id: number;
  name: string;
  meal_type: Meal['category'];
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  ingredients: string | null;
  is_active: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WeightEntry {
  id: number;
  userId: number;
  date: string;
  weight: number;
  notes?: string;
}

export interface BackendWeightEntryDto {
  id: number;
  user_id: number;
  weight: number;
  entry_date: string;
  notes?: string | null;
  created_at?: string;
}

export interface PersonalStats {
  sessionsThisWeek: number;
  sessionsTotal: number;
  weightLost: number;
  streakDays: number;
  weeklyData: Array<{ label: string; sessions: number }>;
  monthlyWeight: Array<{ date: string; weight: number }>;
}

export interface AdminOverviewDto {
  users_total: number;
  admins_total: number;
  active_workout_plans: number;
  active_nutrition_plans: number;
  completed_workout_sessions: number;
  weight_entries_total: number;
}

export interface GlobalStats {
  totalUsers: number;
  totalExercises: number;
  totalMeals: number;
  activeUsers: number;
  weeklySignups: Array<{ label: string; count: number }>;
  goalDistribution: Array<{ label: string; value: number }>;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

export interface Stats {
  totalUsers: number;
  totalExercises: number;
  totalMeals: number;
  activeUsers: number;
  sessionsThisWeek: number;
  avgCalories: number;
}

export interface ProgramGenerationForm {
  goal: string;
  level: string;
  daysPerWeek: number;
  sessionDuration: number;
  preferences: string[];
  constraints: string;
  takesCreatine?: boolean;
}

export interface NutritionGenerationForm {
  goal: string;
  mealsPerDay: number;
  preferences: string[];
  allergies: string[];
  takesCreatine?: boolean;
}
