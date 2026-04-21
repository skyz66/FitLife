import { Component, OnInit, AfterViewChecked } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { SportProgramService } from '../../core/services/sport-program.service';
import { NutritionService } from '../../core/services/nutrition.service';
import { TrackingService } from '../../core/services/tracking.service';
import { User, SportProgram, NutritionPlan, WorkoutSession } from '../../core/models';
import * as feather from 'feather-icons';

@Component({ selector: 'app-dashboard', templateUrl: './dashboard.component.html' })
export class DashboardComponent implements OnInit, AfterViewChecked {
  user: User | null = null;
  program: SportProgram | null = null;
  nutritionPlan: NutritionPlan | null = null;
  stats: any = null;
  loading = true;
  private featherDone = false;

  constructor(
    private auth: AuthService,
    private sport: SportProgramService,
    private nutrition: NutritionService,
    private tracking: TrackingService
  ) {}

  ngOnInit(): void {
    this.user = this.auth.currentUser;
    const uid = this.user?.id || 1;

    this.sport.getCurrentProgram(uid).subscribe(p => {
      this.program = p;
      this.checkLoading();
    });
    this.nutrition.getCurrentPlan(uid).subscribe(n => {
      this.nutritionPlan = n;
      this.checkLoading();
    });
    this.tracking.getPersonalStats(uid).subscribe(s => {
      this.stats = s;
      this.checkLoading();
    });
  }

  private loaded = 0;
  checkLoading(): void {
    this.loaded++;
    if (this.loaded >= 3) this.loading = false;
  }

  ngAfterViewChecked(): void {
    if (!this.featherDone && !this.loading) {
      feather.replace();
      this.featherDone = true;
    }
  }

  get bmi(): number {
    if (!this.user) return 0;
    const h = this.user.height / 100;
    return Math.round((this.user.weight / (h * h)) * 10) / 10;
  }

  get bmiCategory(): string { return this.sport.getBMICategory(this.bmi); }

  get bmiColor(): string {
    if (this.bmi < 18.5) return 'text-blue-600';
    if (this.bmi < 25) return 'text-green-600';
    if (this.bmi < 30) return 'text-amber-600';
    return 'text-red-600';
  }

  get goalLabel(): string {
    const g: any = { lose_weight: 'Perte de poids', maintain: 'Maintien', gain_muscle: 'Prise de masse' };
    return g[this.user?.goal || 'maintain'] || '';
  }

  get activityLabel(): string {
    const a: any = { low: 'Faible', moderate: 'Modéré', high: 'Élevé' };
    return a[this.user?.activityLevel || 'moderate'] || '';
  }

  get todaySessions(): WorkoutSession[] {
    if (!this.program) return [];
    const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const today = days[new Date().getDay()];
    return this.program.sessions.filter(s => s.day === today);
  }

  get todayMeals() {
    return this.nutritionPlan?.days[0]?.meals || [];
  }

  get caloriesNeeded(): number { return this.nutritionPlan?.calorieNeeds || 0; }

  getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  Math = Math;


  get firstName(): string { return this.user?.name?.split(' ')[0] || ''; }
}
