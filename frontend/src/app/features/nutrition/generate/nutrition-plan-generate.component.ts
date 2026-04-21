import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { User } from '../../../core/models';
import { AiNutritionGenerationPayload, DietPlan } from '../../../core/models/nutrition-plan.model';
import { NutritionPlanService } from '../../../core/services/nutrition-plan.service';
import { ProfileService } from '../../../core/services/profile.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';

type ProfileField = 'age' | 'sex' | 'height' | 'weight' | 'goal' | 'activityLevel';

@Component({
  selector: 'app-nutrition-plan-generate',
  templateUrl: './nutrition-plan-generate.component.html'
})
export class NutritionPlanGenerateComponent implements OnInit {
  form!: FormGroup;
  loading = false;
  profileLoaded = false;
  errorMessage = '';
  generatedPlan: DietPlan | null = null;

  missingFields: Record<ProfileField, boolean> = {
    age: false,
    sex: false,
    height: false,
    weight: false,
    goal: false,
    activityLevel: false
  };

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private profileService: ProfileService,
    private nutritionPlanService: NutritionPlanService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      age: [null, [Validators.required, Validators.min(1)]],
      sex: [null, [Validators.required]],
      height: [null, [Validators.required, Validators.min(1)]],
      weight: [null, [Validators.required, Validators.min(1)]],
      goal: [null, [Validators.required]],
      activityLevel: [null, [Validators.required]],
      mealsPerDay: [4, [Validators.required, Validators.min(2), Validators.max(6)]],
      allergiesInput: [''],
      takesCreatine: [false]
    });

    this.loadProfileData();
  }

  get f(): Record<string, AbstractControl> {
    return this.form.controls;
  }

  get hasMissingProfileFields(): boolean {
    return Object.values(this.missingFields).some(Boolean);
  }

  isInvalid(controlName: string, errorCode?: string): boolean {
    const control = this.f[controlName];
    if (!control || (!control.touched && !control.dirty)) {
      return false;
    }

    if (!errorCode) {
      return control.invalid;
    }

    return !!control.errors?.[errorCode];
  }

  generatePlan(): void {
    this.errorMessage = '';
    this.generatedPlan = null;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: AiNutritionGenerationPayload = {
      userId: this.auth.currentUser?.id || 1,
      age: Number(this.f['age'].value),
      sex: this.f['sex'].value,
      height: Number(this.f['height'].value),
      weight: Number(this.f['weight'].value),
      goal: this.f['goal'].value,
      activityLevel: this.f['activityLevel'].value,
      allergies: this.parseAllergies(this.f['allergiesInput'].value),
      mealsPerDay: Number(this.f['mealsPerDay'].value),
      takesCreatine: Boolean(this.f['takesCreatine'].value)
    };

    this.loading = true;

    this.nutritionPlanService
      .generateNutritionPlan(payload)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: plan => {
          this.generatedPlan = plan;
          this.toast.success('Nutrition plan generated successfully');
        },
        error: (error: unknown) => {
          this.errorMessage = this.resolveErrorMessage(
            error,
            'Unable to generate nutrition plan. Please try again.'
          );
          this.toast.error(this.errorMessage);
        }
      });
  }

  viewPlan(): void {
    this.router.navigate(['/nutrition/view']);
  }

  private loadProfileData(): void {
    this.profileService.getProfile().subscribe({
      next: profile => {
        this.applyProfile(profile || this.auth.currentUser);
        this.profileLoaded = true;
      },
      error: () => {
        this.applyProfile(this.auth.currentUser);
        this.profileLoaded = true;
      }
    });
  }

  private applyProfile(profile: User | null): void {
    this.form.patchValue({
      age: profile?.age ?? null,
      sex: profile?.sex ?? null,
      height: profile?.height ?? null,
      weight: profile?.weight ?? null,
      goal: profile?.goal ?? null,
      activityLevel: profile?.activityLevel ?? null
    });

    this.missingFields = {
      age: !this.isPositiveNumber(profile?.age),
      sex: !profile?.sex,
      height: !this.isPositiveNumber(profile?.height),
      weight: !this.isPositiveNumber(profile?.weight),
      goal: !profile?.goal,
      activityLevel: !profile?.activityLevel
    };
  }

  private parseAllergies(value: unknown): string[] {
    const raw = String(value || '');
    return raw
      .split(/[,\n]/)
      .map(item => item.trim().toLowerCase())
      .filter(Boolean);
  }

  private isPositiveNumber(value: number | undefined): boolean {
    return typeof value === 'number' && Number.isFinite(value) && value > 0;
  }

  private resolveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && typeof error.message === 'string' && error.message.trim() !== '') {
      return error.message;
    }

    return fallback;
  }
}
