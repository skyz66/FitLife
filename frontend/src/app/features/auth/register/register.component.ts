import { AfterViewInit, Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import * as feather from 'feather-icons';
import { finalize } from 'rxjs/operators';
import { RegisterPayload } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { passwordMatchValidator } from '../../../core/validators/password-match.validator';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html'
})
export class RegisterComponent implements OnInit, AfterViewInit {
  form!: FormGroup;
  currentStep: 1 | 2 = 1;
  loading = false;

  readonly goalOptions: Array<{ value: RegisterPayload['goal']; label: string; hint: string }> = [
    { value: 'lose_weight', label: 'Lose weight', hint: 'Calorie deficit focus' },
    { value: 'maintain', label: 'Maintain', hint: 'Keep current shape' },
    { value: 'gain_muscle', label: 'Gain muscle', hint: 'Strength and mass focus' }
  ];

  readonly activityOptions: Array<{ value: RegisterPayload['activityLevel']; label: string; hint: string }> = [
    { value: 'low', label: 'Low', hint: '1-2 sessions/week' },
    { value: 'moderate', label: 'Moderate', hint: '3-4 sessions/week' },
    { value: 'high', label: 'High', hint: '5+ sessions/week' }
  ];

  private readonly stepOneFields = ['fullName', 'email', 'password', 'confirmPassword'] as const;
  private readonly stepTwoFields = ['age', 'sex', 'height', 'weight', 'goal', 'activityLevel'] as const;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    if (this.auth.isLoggedIn) {
      this.router.navigate(['/dashboard']);
      return;
    }

    this.form = this.fb.group(
      {
        fullName: ['', [Validators.required]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
        age: [null, [Validators.required, Validators.pattern(/^\d+$/), Validators.min(1)]],
        sex: [null, [Validators.required]],
        height: [null, [Validators.required, Validators.pattern(/^\d+(\.\d+)?$/), Validators.min(1)]],
        weight: [null, [Validators.required, Validators.pattern(/^\d+(\.\d+)?$/), Validators.min(1)]],
        goal: [null, [Validators.required]],
        activityLevel: [null, [Validators.required]]
      },
      { validators: passwordMatchValidator('password', 'confirmPassword') }
    );
  }

  ngAfterViewInit(): void {
    setTimeout(() => feather.replace(), 50);
  }

  get progressWidth(): string {
    return this.currentStep === 1 ? '50%' : '100%';
  }

  get passwordMismatch(): boolean {
    const passwordTouched = this.control('password').touched || this.control('confirmPassword').touched;
    return passwordTouched && this.form.hasError('passwordMismatch');
  }

  control(controlName: string): AbstractControl {
    return this.form.get(controlName)!;
  }

  isInvalid(controlName: string, error?: string): boolean {
    const control = this.control(controlName);
    if (!control.touched && !control.dirty) {
      return false;
    }

    if (!error) {
      return control.invalid;
    }

    return !!control.errors?.[error];
  }

  nextStep(): void {
    this.markFieldsAsTouched(this.stepOneFields);

    if (this.hasInvalidFields(this.stepOneFields) || this.form.hasError('passwordMismatch')) {
      return;
    }

    this.currentStep = 2;
    setTimeout(() => feather.replace(), 50);
  }

  previousStep(): void {
    this.currentStep = 1;
    setTimeout(() => feather.replace(), 50);
  }

  submit(): void {
    this.markFieldsAsTouched(this.stepTwoFields);

    if (this.form.invalid) {
      if (this.hasInvalidFields(this.stepOneFields) || this.form.hasError('passwordMismatch')) {
        this.currentStep = 1;
      }
      return;
    }

    const payload: RegisterPayload = {
      fullName: String(this.control('fullName').value).trim(),
      email: String(this.control('email').value).trim(),
      password: String(this.control('password').value),
      age: Number(this.control('age').value),
      sex: this.control('sex').value,
      height: Number(this.control('height').value),
      weight: Number(this.control('weight').value),
      goal: this.control('goal').value,
      activityLevel: this.control('activityLevel').value
    };

    this.loading = true;

    this.auth
      .register(payload)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: () => {
          this.toast.success('Account created successfully');
          this.router.navigate(['/dashboard']);
        },
        error: error => {
          this.toast.error(error?.message || 'Unable to create account');
        }
      });
  }

  private markFieldsAsTouched(fieldNames: readonly string[]): void {
    for (const fieldName of fieldNames) {
      this.control(fieldName).markAsTouched();
      this.control(fieldName).updateValueAndValidity({ onlySelf: true });
    }
  }

  private hasInvalidFields(fieldNames: readonly string[]): boolean {
    return fieldNames.some(fieldName => this.control(fieldName).invalid);
  }
}
