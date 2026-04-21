import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { TrackingService } from '../../../core/services/tracking.service';
import { ToastService } from '../../../core/services/toast.service';
import { WeightEntry } from '../../../core/models';
import * as feather from 'feather-icons';

@Component({ selector: 'app-weight', templateUrl: './weight.component.html' })
export class WeightComponent implements OnInit, AfterViewInit {
  form!: FormGroup;
  entries: WeightEntry[] = [];
  loading = true;
  saving = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private tracking: TrackingService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      weight: ['', [Validators.required, Validators.min(20), Validators.max(300)]],
      date: [new Date().toISOString().slice(0, 10), Validators.required],
    });
    this.loadEntries();
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 100); }

  loadEntries(): void {
    const uid = this.auth.currentUser?.id || 1;
    this.tracking.getWeightHistory(uid).subscribe(e => {
      this.entries = [...e].reverse();
      this.loading = false;
      setTimeout(() => feather.replace(), 100);
    });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const uid = this.auth.currentUser?.id || 1;
    this.tracking.addWeightEntry(uid, this.form.value.weight, this.form.value.date).subscribe({
      next: (entry) => {
        this.entries.unshift(entry);
        this.form.get('weight')?.reset();
        this.saving = false;
        this.toast.success(`Poids de ${entry.weight} kg enregistré ! ✓`);
      },
      error: () => { this.saving = false; this.toast.error('Erreur lors de l\'enregistrement.'); }
    });
  }

  get currentWeight(): number { return this.entries[0]?.weight || 0; }
  get startWeight(): number { return this.entries[this.entries.length - 1]?.weight || 0; }
  get weightDiff(): number { return Math.round((this.currentWeight - this.startWeight) * 10) / 10; }

  get chartBars(): { weight: number; date: string; height: number }[] {
    const rev = [...this.entries].reverse().slice(-12);
    const max = Math.max(...rev.map(e => e.weight));
    const min = Math.min(...rev.map(e => e.weight));
    const range = max - min || 1;
    return rev.map(e => ({
      weight: e.weight,
      date: e.date.slice(5),
      height: 20 + ((e.weight - min) / range) * 80,
    }));
  }

  Math = Math;
}
