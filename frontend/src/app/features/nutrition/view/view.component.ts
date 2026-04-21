import { Component, OnInit, AfterViewInit } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { DietDay, DietPlan, Meal } from '../../../core/models/nutrition-plan.model';
import { NutritionPlanService } from '../../../core/services/nutrition-plan.service';
import * as feather from 'feather-icons';

@Component({ selector: 'app-nutrition-view', templateUrl: './view.component.html' })
export class NutritionViewComponent implements OnInit, AfterViewInit {
  plan: DietPlan | null = null;
  loading = true;
  selectedDay: DietDay | null = null;

  constructor(private auth: AuthService, private nutritionPlanService: NutritionPlanService) {}

  ngOnInit(): void {
    const uid = this.auth.currentUser?.id || 1;
    this.nutritionPlanService.getCurrentNutritionPlan(uid).subscribe(p => {
      this.plan = p;
      if (p) this.selectedDay = p.days[0];
      this.loading = false;
      setTimeout(() => feather.replace(), 100);
    });
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 100); }

  selectDay(day: DietDay): void {
    this.selectedDay = day;
    setTimeout(() => feather.replace(), 50);
  }

  mealIcon(cat: string): string {
    const icons: any = { breakfast: '🥣', lunch: '🍽️', dinner: '🌙', snack: '🍎' };
    return icons[cat] || '🍴';
  }

  mealLabel(cat: string): string {
    const l: any = { breakfast: 'Petit-déjeuner', lunch: 'Déjeuner', dinner: 'Dîner', snack: 'Collation' };
    return l[cat] || cat;
  }

  get mealOrder(): Meal['category'][] { return ['breakfast', 'lunch', 'snack', 'dinner']; }

  getMealsByCategory(cat: string): Meal[] {
    return this.selectedDay?.meals.filter(m => m.category === cat) || [];
  }

  get totalProtein(): number { return this.selectedDay?.meals.reduce((s, m) => s + (m.protein || 0), 0) || 0; }
  get totalCarbs(): number { return this.selectedDay?.meals.reduce((s, m) => s + (m.carbs || 0), 0) || 0; }
  get totalFat(): number { return this.selectedDay?.meals.reduce((s, m) => s + (m.fat || 0), 0) || 0; }
}
