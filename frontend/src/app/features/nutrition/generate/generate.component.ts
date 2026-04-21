import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NutritionService } from '../../../core/services/nutrition.service';
import { ToastService } from '../../../core/services/toast.service';
import { NutritionPlan } from '../../../core/models';
import * as feather from 'feather-icons';

@Component({ selector: 'app-nutrition-generate', templateUrl: './generate.component.html' })
export class NutritionGenerateComponent implements OnInit, AfterViewInit {
  form!: FormGroup;
  loading = false;
  generatedPlan: NutritionPlan | null = null;

  preferences = [
    { v: 'vegetarien', l: '🥗 Végétarien' }, { v: 'vegan', l: '🌿 Vegan' },
    { v: 'sans-gluten', l: '🌾 Sans gluten' }, { v: 'mediterraneen', l: '🫒 Méditerranéen' },
    { v: 'high-protein', l: '💪 Riche en protéines' }, { v: 'low-carb', l: '⚡ Low Carb' },
  ];

  allergies = [
    { v: 'lactose', l: '🥛 Lactose' }, { v: 'gluten', l: '🌾 Gluten' },
    { v: 'arachides', l: '🥜 Arachides' }, { v: 'fruits-de-mer', l: '🦐 Fruits de mer' },
    { v: 'oeufs', l: '🥚 Œufs' }, { v: 'noix', l: '🌰 Noix' },
  ];

  selectedPrefs: string[] = [];
  selectedAllergies: string[] = [];

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private nutrition: NutritionService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const user = this.auth.currentUser;
    this.form = this.fb.group({
      goal: [user?.goal || 'lose_weight', Validators.required],
      mealsPerDay: [3, [Validators.required, Validators.min(2), Validators.max(6)]],
    });
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }

  togglePref(v: string, arr: string[]): void {
    const i = arr.indexOf(v);
    if (i === -1) arr.push(v);
    else arr.splice(i, 1);
  }

  get calorieNeeds(): number {
    const user = this.auth.currentUser;
    if (!user) return 0;
    return this.nutrition.calculateCalorieNeeds(user);
  }

  generate(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    const user = this.auth.currentUser!;
    const formVal = { ...this.form.value, preferences: this.selectedPrefs, allergies: this.selectedAllergies };

    this.nutrition.generatePlan(user.id, formVal, user).subscribe({
      next: (plan) => {
        this.generatedPlan = plan;
        this.loading = false;
        this.toast.success('Plan nutritionnel généré avec succès ! 🥗');
        setTimeout(() => feather.replace(), 100);
      },
      error: () => { this.loading = false; this.toast.error('Erreur lors de la génération.'); }
    });
  }

  viewPlan(): void { this.router.navigate(['/nutrition/view']); }
}
