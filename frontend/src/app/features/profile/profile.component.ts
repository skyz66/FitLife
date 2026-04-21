import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { SportProgramService } from '../../core/services/sport-program.service';
import { NutritionService } from '../../core/services/nutrition.service';
import { User } from '../../core/models';
import * as feather from 'feather-icons';

@Component({ selector: 'app-profile', templateUrl: './profile.component.html' })
export class ProfileComponent implements OnInit, AfterViewInit {
  user: User | null = null;
  form!: FormGroup;
  editing = false;
  loading = false;

  constructor(
    private auth: AuthService,
    private fb: FormBuilder,
    private toast: ToastService,
    private sport: SportProgramService,
    private nutrition: NutritionService
  ) {}

  ngOnInit(): void {
    this.user = this.auth.currentUser;
    this.initForm();
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }

  initForm(): void {
    this.form = this.fb.group({
      name: [this.user?.name, [Validators.required]],
      age: [this.user?.age, [Validators.required, Validators.min(12), Validators.max(99)]],
      sex: [this.user?.sex, Validators.required],
      height: [this.user?.height, [Validators.required, Validators.min(100), Validators.max(250)]],
      weight: [this.user?.weight, [Validators.required, Validators.min(30)]],
      goal: [this.user?.goal, Validators.required],
      activityLevel: [this.user?.activityLevel, Validators.required],
    });
  }

  get f() { return this.form.controls; }

  get bmi(): number {
    if (!this.user) return 0;
    const h = this.user.height / 100;
    return Math.round((this.user.weight / (h * h)) * 10) / 10;
  }

  get bmiCategory(): string { return this.sport.getBMICategory(this.bmi); }

  get calorieNeeds(): number {
    if (!this.user) return 0;
    return this.nutrition.calculateCalorieNeeds(this.user);
  }

  get goalLabel(): string {
    const g: any = { lose_weight: '🔥 Perte de poids', maintain: '⚖️ Maintien', gain_muscle: '💪 Prise de masse' };
    return g[this.user?.goal || ''] || '';
  }

  toggleEdit(): void {
    this.editing = !this.editing;
    if (!this.editing) this.initForm();
    setTimeout(() => feather.replace(), 50);
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.auth.updateProfile(this.form.value).subscribe({
      next: (u) => {
        this.user = u;
        this.loading = false;
        this.editing = false;
        this.toast.success('Profil mis à jour avec succès !');
        setTimeout(() => feather.replace(), 50);
      },
      error: () => { this.loading = false; this.toast.error('Erreur lors de la mise à jour.'); }
    });
  }

  getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

}
