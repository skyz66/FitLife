import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import * as feather from 'feather-icons';

@Component({
  selector: 'app-forgot-password',
  template: `
    <div class="animate-fade">
      <div *ngIf="!sent">
        <div class="w-14 h-14 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center mb-6">
          <i data-feather="key" class="w-6 h-6 text-primary-600"></i>
        </div>
        <h1 class="font-display text-3xl font-bold text-zinc-900 dark:text-white mb-2">Mot de passe oublié</h1>
        <p class="text-zinc-500 dark:text-zinc-400 mb-8">Entrez votre email et nous vous enverrons un lien de réinitialisation.</p>
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
          <div>
            <label class="label">Adresse email</label>
            <div class="relative">
              <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"><i data-feather="mail" class="w-4 h-4"></i></span>
              <input formControlName="email" type="email" class="input pl-10" placeholder="votre@email.com">
            </div>
            <p *ngIf="f['email'].touched && f['email'].invalid" class="mt-1 text-xs text-red-500">Email invalide</p>
          </div>
          <button type="submit" [disabled]="loading" class="btn-primary w-full flex items-center justify-center gap-2 py-3">
            <span *ngIf="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            {{ loading ? 'Envoi...' : 'Envoyer le lien' }}
          </button>
        </form>
      </div>
      <div *ngIf="sent" class="text-center animate-slide">
        <div class="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
          <i data-feather="check-circle" class="w-8 h-8 text-green-500"></i>
        </div>
        <h2 class="font-display text-2xl font-bold text-zinc-900 dark:text-white mb-2">Email envoyé !</h2>
        <p class="text-zinc-500 dark:text-zinc-400 mb-6">Vérifiez votre boîte mail et suivez les instructions.</p>
        <a routerLink="/login" class="btn-primary inline-flex items-center gap-2">
          <i data-feather="arrow-left" class="w-4 h-4"></i> Retour à la connexion
        </a>
      </div>
      <a *ngIf="!sent" routerLink="/login" class="flex items-center gap-2 mt-6 text-sm text-zinc-500 hover:text-primary-600 transition-colors">
        <i data-feather="arrow-left" class="w-4 h-4"></i> Retour à la connexion
      </a>
    </div>
  `,
})
export class ForgotPasswordComponent implements OnInit, AfterViewInit {
  form!: FormGroup;
  loading = false;
  sent = false;

  constructor(private fb: FormBuilder, private auth: AuthService, private toast: ToastService) {}

  ngOnInit(): void { this.form = this.fb.group({ email: ['', [Validators.required, Validators.email]] }); }
  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }
  get f() { return this.form.controls; }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.auth.forgotPassword(this.form.value.email).subscribe(() => { this.loading = false; this.sent = true; setTimeout(() => feather.replace(), 50); });
  }
}
