import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import * as feather from 'feather-icons';

@Component({ selector: 'app-login', templateUrl: './login.component.html' })
export class LoginComponent implements OnInit, AfterViewInit {
  form!: FormGroup;
  loading = false;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    if (this.auth.isLoggedIn) this.redirect();
    this.form = this.fb.group({
      email: ['user@fitlife.com', [Validators.required, Validators.email]],
      password: ['password', Validators.required],
    });
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }

  get f() { return this.form.controls; }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    const { email, password } = this.form.value;
    this.auth.login(email, password).subscribe({
      next: () => { this.toast.success('Connexion réussie ! Bienvenue 👋'); this.redirect(); },
      error: (e) => { this.toast.error(e.message); this.loading = false; },
    });
  }

  redirect(): void {
    this.router.navigate(this.auth.isAdmin ? ['/admin'] : ['/dashboard']);
  }

  fillDemo(role: 'user' | 'admin'): void {
    if (role === 'admin') this.form.setValue({ email: 'admin@fitlife.com', password: 'admin123' });
    else this.form.setValue({ email: 'user@fitlife.com', password: 'password' });
  }
}
