import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SportProgramService } from '../../../core/services/sport-program.service';
import { ToastService } from '../../../core/services/toast.service';
import { SportProgram } from '../../../core/models';
import * as feather from 'feather-icons';

@Component({ selector: 'app-sport-generate', templateUrl: './generate.component.html' })
export class SportGenerateComponent implements OnInit, AfterViewInit {
  form!: FormGroup;
  loading = false;
  generatedProgram: SportProgram | null = null;

  preferences = [
    { v: 'musculation', l: '🏋️ Musculation' },
    { v: 'cardio', l: '🏃 Cardio' },
    { v: 'yoga', l: '🧘 Yoga' },
    { v: 'hiit', l: '⚡ HIIT' },
    { v: 'natation', l: '🏊 Natation' },
    { v: 'cyclisme', l: '🚴 Cyclisme' },
  ];

  selectedPrefs: string[] = [];

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private sport: SportProgramService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const user = this.auth.currentUser;
    this.form = this.fb.group({
      goal: [user?.goal || 'lose_weight', Validators.required],
      level: ['beginner', Validators.required],
      daysPerWeek: [3, [Validators.required, Validators.min(1), Validators.max(7)]],
      sessionDuration: [45, Validators.required],
      constraints: [''],
    });
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }

  togglePref(v: string): void {
    const i = this.selectedPrefs.indexOf(v);
    if (i === -1) this.selectedPrefs.push(v);
    else this.selectedPrefs.splice(i, 1);
  }

  isPrefSelected(v: string): boolean { return this.selectedPrefs.includes(v); }

  get bmi(): number {
    const u = this.auth.currentUser;
    if (!u) return 0;
    const h = u.height / 100;
    return Math.round((u.weight / (h * h)) * 10) / 10;
  }

  generate(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    const user = this.auth.currentUser!;
    const bmi = this.bmi;
    const formVal = { ...this.form.value, preferences: this.selectedPrefs };

    this.sport.generateProgram(user.id, formVal, bmi).subscribe({
      next: (prog) => {
        this.generatedProgram = prog;
        this.loading = false;
        this.toast.success('Programme généré avec succès ! 🎉');
        setTimeout(() => feather.replace(), 100);
      },
      error: () => { this.loading = false; this.toast.error('Erreur lors de la génération.'); }
    });
  }

  viewProgram(): void { this.router.navigate(['/sport-program/view']); }
}
