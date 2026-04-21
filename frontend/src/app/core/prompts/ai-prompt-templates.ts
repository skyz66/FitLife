export interface WorkoutPromptInput {
  age: number;
  sex: 'male' | 'female';
  height: number;
  weight: number;
  goal: 'lose_weight' | 'maintain' | 'gain_muscle';
  activityLevel: 'low' | 'moderate' | 'high';
  trainingLevel: 'beginner' | 'intermediate' | 'advanced';
  daysPerWeek: number;
  sessionDuration: number;
  injuriesOrLimitations: string;
  takesCreatine: boolean;
  durationWeeks?: number;
}

export interface NutritionPromptInput {
  age: number;
  sex: 'male' | 'female';
  height: number;
  weight: number;
  goal: 'lose_weight' | 'maintain' | 'gain_muscle';
  activityLevel: 'low' | 'moderate' | 'high';
  allergies: string[];
  mealsPerDay: number;
  takesCreatine: boolean;
  durationWeeks?: number;
}

function prettyJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function buildWorkoutPrompt(input: WorkoutPromptInput): string {
  const hydrationInstruction = input.takesCreatine
    ? '- User consumes creatine. Include: "Increase water intake to at least 3-4 liters per day".'
    : '- User does not consume creatine. Keep normal hydration advice.';

  return [
    'You are an expert strength coach.',
    'Generate a realistic, progressive coaching-style workout program.',
    '',
    'STRICT RULES:',
    '- Multi-week plan with minimum 4 weeks.',
    '- EACH WEEK MUST BE DIFFERENT.',
    '- Do NOT duplicate Week 1 into Week 2/3/4.',
    '- Week 1 = base level.',
    '- Week 2 = slight progression.',
    '- Week 3 = more challenging.',
    '- Week 4 = highest safe intensity.',
    '- Progress via reps, sets, duration, intensity, or exercise variation.',
    '- Keep plan safe and avoid dangerous movements.',
    hydrationInstruction,
    '',
    'Output rules:',
    '- Return valid JSON only.',
    '- No markdown, no code fences, no text outside JSON.',
    '- Use this top-level structure exactly:',
    prettyJson({
      workoutPlan: {
        programTitle: '',
        goal: '',
        weeks: [
          {
            weekNumber: 1,
            sessions: []
          }
        ]
      }
    }),
    '',
    'User input:',
    prettyJson(input)
  ].join('\n');
}

export function buildNutritionPrompt(input: NutritionPromptInput): string {
  const hydrationInstruction = input.takesCreatine
    ? '- User consumes creatine. Include: "Increase water intake to at least 3-4 liters per day".'
    : '- User does not consume creatine. Keep normal hydration advice.';

  return [
    'You are an expert sports nutrition coach.',
    'Generate a realistic progressive nutrition plan.',
    '',
    'STRICT RULES:',
    '- Multi-week nutrition plan with minimum 4 weeks.',
    '- Week 1 and Week 2 must be the same nutrition block.',
    '- Week 3 and Week 4 must be a NEW nutrition block.',
    '- Do NOT repeat the same meals across all weeks.',
    '- Change meals between block 1-2 and block 3-4.',
    '- Adjust calories after week 2:',
    '  lose_weight => slight reduction.',
    '  gain_muscle => slight increase.',
    '  maintain => small variation only.',
    '- Reflect realistic gradual evolution and keep everything safe.',
    hydrationInstruction,
    '',
    'Output rules:',
    '- Return valid JSON only.',
    '- No markdown, no code fences, no text outside JSON.',
    '- Use this top-level structure exactly:',
    prettyJson({
      dietPlan: {
        planTitle: '',
        goal: '',
        dailyCalories: 0,
        weeks: [
          {
            weekNumber: 1,
            days: []
          }
        ]
      }
    }),
    '',
    'User input:',
    prettyJson(input)
  ].join('\n');
}

