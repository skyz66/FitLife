import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SportProgramService } from '../../../core/services/sport-program.service';
import { ToastService } from '../../../core/services/toast.service';
import { Exercise } from '../../../core/models';
import * as feather from 'feather-icons';

@Component({ selector: 'app-admin-exercises', templateUrl: './exercises.component.html' })
export class AdminExercisesComponent implements OnInit, AfterViewInit {
  exercises: Exercise[] = [];
  filtered: Exercise[] = [];
  search = '';
  filterLevel = '';
  filterCategory = '';
  showModal = false;
  editingId: number | null = null;
  deleteTargetId: number | null = null;
  showConfirm = false;
  saving = false;
  form!: FormGroup;
  page = 1;
  pageSize = 8;

  categories = ['Force', 'Cardio', 'Gainage', 'Stretching', 'HIIT'];
  levels = ['beginner', 'intermediate', 'advanced'];
  muscleGroups = ['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Abdominaux', 'Obliques', 'Cardio', 'Corps entier', 'Jambes'];

  constructor(private sport: SportProgramService, private toast: ToastService, private fb: FormBuilder) {}

  ngOnInit(): void {
    this.sport.getAllExercises().subscribe(e => { this.exercises = e; this.applyFilters(); });
    this.initForm();
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }

  initForm(ex?: Exercise): void {
    this.form = this.fb.group({
      name: [ex?.name || '', Validators.required],
      category: [ex?.category || 'Force', Validators.required],
      level: [ex?.level || 'beginner', Validators.required],
      muscleGroup: [ex?.muscleGroup || 'Corps entier', Validators.required],
      description: [ex?.description || '', Validators.required],
      sets: [ex?.sets || 3, [Validators.min(1), Validators.max(10)]],
      reps: [ex?.reps || 12],
      duration: [ex?.duration || null],
      restSeconds: [ex?.restSeconds || 60],
    });
  }

  applyFilters(): void {
    this.filtered = this.exercises.filter(e => {
      const q = this.search.toLowerCase();
      const nameMatch = !q || e.name.toLowerCase().includes(q) || e.muscleGroup.toLowerCase().includes(q);
      const levelMatch = !this.filterLevel || e.level === this.filterLevel;
      const catMatch = !this.filterCategory || e.category === this.filterCategory;
      return nameMatch && levelMatch && catMatch;
    });
    this.page = 1;
  }

  get paged(): Exercise[] { return this.filtered.slice((this.page - 1) * this.pageSize, this.page * this.pageSize); }
  get totalPages(): number { return Math.ceil(this.filtered.length / this.pageSize); }
  get pages(): number[] { return Array.from({ length: this.totalPages }, (_, i) => i + 1); }

  openCreate(): void { this.editingId = null; this.initForm(); this.showModal = true; setTimeout(() => feather.replace(), 50); }

  openEdit(ex: Exercise): void {
    this.editingId = ex.id;
    this.initForm(ex);
    this.showModal = true;
    setTimeout(() => feather.replace(), 50);
  }

  closeModal(): void { this.showModal = false; this.editingId = null; }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const data = this.form.value;
    if (this.editingId) {
      this.sport.updateExercise(this.editingId, data).subscribe(() => {
        this.sport.getAllExercises().subscribe(e => { this.exercises = e; this.applyFilters(); });
        this.saving = false; this.closeModal();
        this.toast.success('Exercice mis à jour !'); setTimeout(() => feather.replace(), 100);
      });
    } else {
      this.sport.createExercise(data).subscribe(() => {
        this.sport.getAllExercises().subscribe(e => { this.exercises = e; this.applyFilters(); });
        this.saving = false; this.closeModal();
        this.toast.success('Exercice créé avec succès !'); setTimeout(() => feather.replace(), 100);
      });
    }
  }

  confirmDelete(id: number): void { this.deleteTargetId = id; this.showConfirm = true; }

  doDelete(): void {
    this.sport.deleteExercise(this.deleteTargetId!).subscribe(() => {
      this.sport.getAllExercises().subscribe(e => { this.exercises = e; this.applyFilters(); });
      this.showConfirm = false; this.deleteTargetId = null;
      this.toast.success('Exercice supprimé.'); setTimeout(() => feather.replace(), 100);
    });
  }

  levelColor(level: string): string {
    const c: any = { beginner: 'bg-green-100 text-green-700', intermediate: 'bg-amber-100 text-amber-700', advanced: 'bg-red-100 text-red-700' };
    return c[level] || c['beginner'];
  }

  levelLabel(level: string): string {
    const l: any = { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' };
    return l[level] || level;
  }
}
