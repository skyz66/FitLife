export type WorkoutSex = 'male' | 'female';
export type WorkoutGoal = 'lose_weight' | 'maintain' | 'gain_muscle';
export type WorkoutActivityLevel = 'low' | 'moderate' | 'high';
export type WorkoutTrainingLevel = 'beginner' | 'intermediate' | 'advanced';

export interface AiWorkoutGenerationPayload {
  userId: number;
  age: number;
  sex: WorkoutSex;
  height: number;
  weight: number;
  goal: WorkoutGoal;
  activityLevel: WorkoutActivityLevel;
  trainingLevel: WorkoutTrainingLevel;
  daysPerWeek: number;
  sessionDuration: number;
  injuriesOrLimitations: string;
  takesCreatine: boolean;
}

export interface WorkoutExercise {
  id: number;
  name: string;
  description: string;
  level: WorkoutTrainingLevel;
  sets?: number;
  reps?: number | string;
  duration?: number;
  restSeconds?: number;
  muscleGroup?: string;
}

export interface WorkoutSession {
  id: number;
  title: string;
  day: string;
  duration: number;
  status: 'pending' | 'done';
  type: string;
  notes?: string;
  completedAt?: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  id: number;
  userId: number;
  title: string;
  bmi: number;
  goal: WorkoutGoal;
  trainingLevel: WorkoutTrainingLevel;
  daysPerWeek: number;
  sessionDuration: number;
  injuriesOrLimitations: string;
  notes?: string;
  generatedAt: string;
  sessions: WorkoutSession[];
}

export interface WorkoutGenerateRequestDto {
  goal?: WorkoutGoal;
  duration_weeks?: number;
  days_per_week?: number;
  training_level?: WorkoutTrainingLevel;
  session_duration?: number;
  injuries_or_limitations?: string;
  activity_level?: WorkoutActivityLevel;
  age?: number;
  sex?: WorkoutSex;
  height?: number;
  weight?: number;
  takes_creatine: boolean;
}

export interface BackendWorkoutExerciseDto {
  id: number;
  session_id: number;
  exercise_name: string;
  sets: number;
  reps: string;
  rest_seconds: number;
  order_index: number;
}

export interface BackendWorkoutSessionDto {
  id: number;
  plan_id: number;
  user_id: number;
  session_date: string;
  focus: string;
  notes: string | null;
  is_completed: boolean | number;
  completed_at?: string | null;
  exercises: BackendWorkoutExerciseDto[];
}

export interface BackendWorkoutPlanDto {
  id: number;
  user_id: number;
  title: string;
  goal: string;
  duration_weeks: number;
  status: 'active' | 'archived';
  generated_by: string;
  created_at: string;
  updated_at?: string;
  sessions: BackendWorkoutSessionDto[];
}

export interface BackendWorkoutHistoryDto {
  id: number;
  title: string;
  goal: string;
  duration_weeks: number;
  status: 'active' | 'archived';
  generated_by: string;
  created_at: string;
  updated_at?: string;
  sessions_count: number;
  completed_sessions: number;
}
