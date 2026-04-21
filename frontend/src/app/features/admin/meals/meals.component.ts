import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NutritionService } from '../../../core/services/nutrition.service';
import { ToastService } from '../../../core/services/toast.service';
import { Meal } from '../../../core/models';
import * as feather from 'feather-icons';

@Component({ selector: 'app-admin-meals', templateUrl: './meals.component.html' })
export class AdminMealsComponent implements OnInit, AfterViewInit {
  meals: Meal[] = [];
  filtered: Meal[] = [];
  search = '';
  filterCategory = '';
  showModal = false;
  editingId: number | null = null;
  deleteTargetId: number | null = null;
  showConfirm = false;
  saving = false;
  form!: FormGroup;
  page = 1;
  pageSize = 8;

  categories = [
    { v: 'breakfast', l: '🥣 Petit-déjeuner' },
    { v: 'lunch', l: '🍽️ Déjeuner' },
    { v: 'dinner', l: '🌙 Dîner' },
    { v: 'snack', l: '🍎 Collation' },
  ];

  constructor(private nutrition: NutritionService, private toast: ToastService, private fb: FormBuilder) {}

  ngOnInit(): void {
    this.nutrition.getAllMeals().subscribe(m => { this.meals = m; this.applyFilters(); });
    this.initForm();
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }

  initForm(meal?: Meal): void {
    this.form = this.fb.group({
      name: [meal?.name || '', Validators.required],
      category: [meal?.category || 'breakfast', Validators.required],
      calories: [meal?.calories || '', [Validators.required, Validators.min(0)]],
      protein: [meal?.protein || ''],
      carbs: [meal?.carbs || ''],
      fat: [meal?.fat || ''],
      portion: [meal?.portion || ''],
      description: [meal?.description || ''],
    });
  }

  applyFilters(): void {
    this.filtered = this.meals.filter(m => {
      const q = this.search.toLowerCase();
      const nameMatch = !q || m.name.toLowerCase().includes(q);
      const catMatch = !this.filterCategory || m.category === this.filterCategory;
      return nameMatch && catMatch;
    });
    this.page = 1;
  }

  get paged(): Meal[] { return this.filtered.slice((this.page - 1) * this.pageSize, this.page * this.pageSize); }
  get totalPages(): number { return Math.ceil(this.filtered.length / this.pageSize); }
  get pages(): number[] { return Array.from({ length: this.totalPages }, (_, i) => i + 1); }

  openCreate(): void { this.editingId = null; this.initForm(); this.showModal = true; setTimeout(() => feather.replace(), 50); }

  openEdit(meal: Meal): void {
    this.editingId = meal.id;
    this.initForm(meal);
    this.showModal = true;
    setTimeout(() => feather.replace(), 50);
  }

  closeModal(): void { this.showModal = false; this.editingId = null; }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const data = this.form.value;
    if (this.editingId) {
      this.nutrition.updateMeal(this.editingId, data).subscribe(() => {
        this.nutrition.getAllMeals().subscribe(m => { this.meals = m; this.applyFilters(); });
        this.saving = false; this.closeModal();
        this.toast.success('Aliment mis à jour !'); setTimeout(() => feather.replace(), 100);
      });
    } else {
      this.nutrition.createMeal(data).subscribe(() => {
        this.nutrition.getAllMeals().subscribe(m => { this.meals = m; this.applyFilters(); });
        this.saving = false; this.closeModal();
        this.toast.success('Aliment créé avec succès !'); setTimeout(() => feather.replace(), 100);
      });
    }
  }

  confirmDelete(id: number): void { this.deleteTargetId = id; this.showConfirm = true; }

  doDelete(): void {
    this.nutrition.deleteMeal(this.deleteTargetId!).subscribe(() => {
      this.nutrition.getAllMeals().subscribe(m => { this.meals = m; this.applyFilters(); });
      this.showConfirm = false; this.deleteTargetId = null;
      this.toast.success('Aliment supprimé.'); setTimeout(() => feather.replace(), 100);
    });
  }

  categoryIcon(cat: string): string {
    const icons: any = { breakfast: '🥣', lunch: '🍽️', dinner: '🌙', snack: '🍎' };
    return icons[cat] || '🍴';
  }

  categoryLabel(cat: string): string {
    const l: any = { breakfast: 'Petit-déjeuner', lunch: 'Déjeuner', dinner: 'Dîner', snack: 'Collation' };
    return l[cat] || cat;
  }

  categoryColor(cat: string): string {
    const c: any = { breakfast: 'bg-amber-100 text-amber-700', lunch: 'bg-blue-100 text-blue-700', dinner: 'bg-purple-100 text-purple-700', snack: 'bg-green-100 text-green-700' };
    return c[cat] || 'bg-surface-100 text-zinc-600';
  }
}
