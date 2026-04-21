import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DietDay, DietPlan, Meal } from '../../../core/models/nutrition-plan.model';
import { AuthService } from '../../../core/services/auth.service';
import { NutritionPlanService } from '../../../core/services/nutrition-plan.service';

@Component({
  selector: 'app-nutrition-plan-view',
  templateUrl: './nutrition-plan-view.component.html'
})
export class NutritionPlanViewComponent implements OnInit {
  plan: DietPlan | null = null;
  loading = true;
  errorMessage = '';

  constructor(
    private auth: AuthService,
    private nutritionPlanService: NutritionPlanService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const userId = this.auth.currentUser?.id || 1;

    this.nutritionPlanService.getCurrentNutritionPlan(userId).subscribe({
      next: plan => {
        this.plan = plan;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Unable to load your nutrition plan.';
      }
    });
  }

  get goalLabel(): string {
    return (this.plan?.goal || '').replace('_', ' ');
  }

  get averageDayCalories(): number {
    if (!this.plan || !this.plan.days.length) {
      return 0;
    }

    const total = this.plan.days.reduce((sum, day) => sum + day.totalCalories, 0);
    return Math.round(total / this.plan.days.length);
  }

  trackDay(_index: number, day: DietDay): string {
    return day.date;
  }

  trackMeal(_index: number, meal: Meal): number {
    return meal.id;
  }

  mealCategoryLabel(category: Meal['category']): string {
    const labels: Record<Meal['category'], string> = {
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      dinner: 'Dinner',
      snack: 'Snack'
    };

    return labels[category];
  }

  calorieDelta(day: DietDay): number {
    if (!this.plan) {
      return 0;
    }

    return day.totalCalories - this.plan.calorieNeeds;
  }

  deltaClass(day: DietDay): string {
    const delta = this.calorieDelta(day);

    if (Math.abs(delta) <= 120) {
      return 'bg-green-100 text-green-700';
    }

    return delta > 0 ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700';
  }

  deltaLabel(day: DietDay): string {
    const delta = this.calorieDelta(day);
    if (Math.abs(delta) <= 120) {
      return 'On target';
    }

    return delta > 0 ? `+${delta} kcal` : `${delta} kcal`;
  }

  goToGenerate(): void {
    this.router.navigate(['/nutrition/generate']);
  }
}
