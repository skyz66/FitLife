import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import {
  ActivityLevel,
  Goal,
  Meal,
  NutritionGenerationForm,
  NutritionPlan,
  User
} from '../models';
import { AiNutritionGenerationPayload, NutritionGoal, NutritionSex } from '../models/nutrition-plan.model';
import { AdminService } from './admin.service';
import { NutritionPlanService } from './nutrition-plan.service';

@Injectable({ providedIn: 'root' })
export class NutritionService {
  private mealsCache: Meal[] = [];

  constructor(
    private readonly nutritionPlans: NutritionPlanService,
    private readonly adminService: AdminService
  ) {}

  calculateCalorieNeeds(user: User): number {
    const bmr =
      user.sex === 'male'
        ? 88.36 + 13.4 * user.weight + 4.8 * user.height - 5.7 * user.age
        : 447.6 + 9.25 * user.weight + 3.1 * user.height - 4.33 * user.age;

    const factors: Record<ActivityLevel, number> = {
      low: 1.375,
      moderate: 1.55,
      high: 1.725
    };

    const tdee = bmr * factors[user.activityLevel];

    if (user.goal === 'lose_weight') {
      return Math.round(tdee - 450);
    }

    if (user.goal === 'gain_muscle') {
      return Math.round(tdee + 300);
    }

    return Math.round(tdee);
  }

  generatePlan(userId: number, form: NutritionGenerationForm, user: User): Observable<NutritionPlan> {
    const payload: AiNutritionGenerationPayload = {
      userId,
      age: user.age,
      sex: this.normalizeSex(user.sex),
      height: user.height,
      weight: user.weight,
      goal: this.normalizeGoal(form.goal, user.goal),
      activityLevel: this.normalizeActivityLevel(user.activityLevel),
      allergies: form.allergies || [],
      mealsPerDay: Number(form.mealsPerDay) || 3,
      takesCreatine: Boolean(form.takesCreatine)
    };

    return this.nutritionPlans.generateNutritionPlan(payload).pipe(
      map(plan => this.mapDietPlanToNutritionPlan(plan))
    );
  }

  getCurrentPlan(userId: number): Observable<NutritionPlan | null> {
    return this.nutritionPlans.getCurrentNutritionPlan(userId).pipe(
      map(plan => (plan ? this.mapDietPlanToNutritionPlan(plan) : null))
    );
  }

  getAllMeals(): Observable<Meal[]> {
    return this.adminService.listMeals(1, 500).pipe(
      map(result => result.meals),
      tap(meals => {
        this.mealsCache = meals.map(meal => ({ ...meal }));
      }),
      map(meals => meals.map(meal => ({ ...meal })))
    );
  }

  getMealsSync(): Meal[] {
    return this.mealsCache.map(meal => ({ ...meal }));
  }

  createMeal(meal: Partial<Meal>): Observable<Meal> {
    return this.adminService.createMeal(meal).pipe(
      tap(created => {
        this.mealsCache = [created, ...this.mealsCache.filter(item => item.id !== created.id)];
      })
    );
  }

  updateMeal(id: number, data: Partial<Meal>): Observable<Meal> {
    return this.adminService.updateMeal(id, data).pipe(
      tap(updated => {
        this.mealsCache = this.mealsCache.map(meal => (meal.id === id ? updated : meal));
      })
    );
  }

  deleteMeal(id: number): Observable<void> {
    return this.adminService.deleteMeal(id).pipe(
      tap(() => {
        this.mealsCache = this.mealsCache.filter(meal => meal.id !== id);
      }),
      catchError(() => of(void 0))
    );
  }

  private mapDietPlanToNutritionPlan(plan: import('../models/nutrition-plan.model').DietPlan): NutritionPlan {
    return {
      id: plan.id,
      userId: plan.userId,
      calorieNeeds: plan.calorieNeeds,
      goal: plan.goal,
      createdAt: plan.createdAt,
      days: plan.days.map(day => ({
        date: day.date,
        totalCalories: day.totalCalories,
        meals: day.meals.map(meal => ({ ...meal }))
      }))
    };
  }

  private normalizeGoal(goal: string, fallback: Goal): NutritionGoal {
    if (goal === 'lose_weight' || goal === 'maintain' || goal === 'gain_muscle') {
      return goal;
    }

    return fallback;
  }

  private normalizeSex(sex: User['sex']): NutritionSex {
    return sex === 'female' ? 'female' : 'male';
  }

  private normalizeActivityLevel(level: User['activityLevel']): ActivityLevel {
    if (level === 'low' || level === 'moderate' || level === 'high') {
      return level;
    }

    return 'moderate';
  }
}
