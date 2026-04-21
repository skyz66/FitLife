import { AfterViewInit, Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import * as feather from 'feather-icons';
import { finalize } from 'rxjs/operators';
import { User } from '../../../core/models';
import {
  AiWorkoutGenerationPayload,
  WorkoutPlan,
  WorkoutTrainingLevel
} from '../../../core/models/workout-plan.model';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../../../core/services/profile.service';
import { ToastService } from '../../../core/services/toast.service';
import { WorkoutPlanService } from '../../../core/services/workout-plan.service';

type ProfileField = 'age' | 'sex' | 'height' | 'weight' | 'goal' | 'activityLevel';

@Component({
  selector: 'app-workout-program-generate',
  templateUrl: './workout-program-generate.component.html'
})
export class WorkoutProgramGenerateComponent implements OnInit, AfterViewInit {
  form!: FormGroup;
  loading = false;
  errorMessage = '';
  generatedPlan: WorkoutPlan | null = null;
  profileLoaded = false;

  missingFields: Record<ProfileField, boolean> = {
    age: false,
    sex: false,
    height: false,
    weight: false,
    goal: false,
    activityLevel: false
  };

  readonly trainingLevelOptions: Array<{ value: WorkoutTrainingLevel; label: string; hint: string }> = [
    { value: 'beginner', label: 'Beginner', hint: 'New to structured training' },
    { value: 'intermediate', label: 'Intermediate', hint: 'Consistent training experience' },
    { value: 'advanced', label: 'Advanced', hint: 'High work capacity and technique' }
  ];

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private profileService: ProfileService,
    private workoutPlanService: WorkoutPlanService,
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
      trainingLevel: ['beginner', [Validators.required]],
      daysPerWeek: [3, [Validators.required, Validators.min(1), Validators.max(7)]],
      sessionDuration: [45, [Validators.required, Validators.min(15), Validators.max(180)]],
      injuriesOrLimitations: ['', [Validators.maxLength(500)]],
      takesCreatine: [false]
    });

    this.loadProfile();
  }

  ngAfterViewInit(): void {
    setTimeout(() => feather.replace(), 50);
  }

  get f(): Record<string, AbstractControl> {
    return this.form.controls;
  }

  get hasMissingProfileFields(): boolean {
    return Object.values(this.missingFields).some(Boolean);
  }

  generate(): void {
    this.errorMessage = '';
    this.generatedPlan = null;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: AiWorkoutGenerationPayload = {
      userId: this.auth.currentUser?.id || 1,
      age: Number(this.f['age'].value),
      sex: this.f['sex'].value,
      height: Number(this.f['height'].value),
      weight: Number(this.f['weight'].value),
      goal: this.f['goal'].value,
      activityLevel: this.f['activityLevel'].value,
      trainingLevel: this.f['trainingLevel'].value,
      daysPerWeek: Number(this.f['daysPerWeek'].value),
      sessionDuration: Number(this.f['sessionDuration'].value),
      injuriesOrLimitations: String(this.f['injuriesOrLimitations'].value || '').trim(),
      takesCreatine: Boolean(this.f['takesCreatine'].value)
    };

    this.loading = true;

    this.workoutPlanService
      .generateWorkoutPlan(payload)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: plan => {
          this.generatedPlan = plan;
          this.toast.success('Workout plan generated successfully');
          setTimeout(() => feather.replace(), 50);
        },
        error: (error: unknown) => {
          this.errorMessage = this.resolveErrorMessage(
            error,
            'Unable to generate your workout plan right now. Please try again.'
          );
          this.toast.error(this.errorMessage);
        }
      });
  }

  goToPlanView(): void {
    this.router.navigate(['/sport-program/view']);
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

  private loadProfile(): void {
    this.profileService.getProfile().subscribe({
      next: profile => {
        this.applyProfileToForm(profile || this.auth.currentUser);
        this.profileLoaded = true;
      },
      error: () => {
        this.applyProfileToForm(this.auth.currentUser);
        this.profileLoaded = true;
      }
    });
  }

  private applyProfileToForm(profile: User | null): void {
    this.form.patchValue({
      age: profile?.age ?? null,
      sex: profile?.sex ?? null,
      height: profile?.height ?? null,
      weight: profile?.weight ?? null,
      goal: profile?.goal ?? null,
      activityLevel: profile?.activityLevel ?? null
    });

    this.missingFields = {
      age: !this.hasValidPositiveNumber(profile?.age),
      sex: !profile?.sex,
      height: !this.hasValidPositiveNumber(profile?.height),
      weight: !this.hasValidPositiveNumber(profile?.weight),
      goal: !profile?.goal,
      activityLevel: !profile?.activityLevel
    };
  }

  private hasValidPositiveNumber(value: number | undefined): boolean {
    return typeof value === 'number' && Number.isFinite(value) && value > 0;
  }

  private resolveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && typeof error.message === 'string' && error.message.trim() !== '') {
      return error.message;
    }

    return fallback;
  }
}
