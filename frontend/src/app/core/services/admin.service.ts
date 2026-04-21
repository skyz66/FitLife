import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import {
  ActivityLevel,
  AdminOverviewDto,
  ApiSuccessResponse,
  BackendExerciseDto,
  BackendMealTemplateDto,
  BackendUserDto,
  Exercise,
  Goal,
  Meal,
  PaginationMeta,
  Sex,
  User
} from '../models';
import { ApiService } from './api.service';

export interface AdminUsersResult {
  users: User[];
  pagination?: PaginationMeta;
}

export interface AdminExercisesResult {
  exercises: Exercise[];
  pagination?: PaginationMeta;
}

export interface AdminMealsResult {
  meals: Meal[];
  pagination?: PaginationMeta;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private usersCache: User[] = [];
  private exercisesCache: Exercise[] = [];
  private mealsCache: Meal[] = [];

  constructor(private readonly api: ApiService) {}

  listUsers(page = 1, perPage = 100): Observable<AdminUsersResult> {
    return this.api
      .get<ApiSuccessResponse<BackendUserDto[]>>('/api/admin/users', {
        params: { page, per_page: perPage }
      })
      .pipe(
        map(response => {
          const users = response.data.map(user => this.mapBackendUser(user));
          const pagination = this.extractPagination(response.meta);
          return { users, pagination };
        }),
        tap(result => {
          this.usersCache = result.users.map(user => ({ ...user }));
        }),
        catchError(error => this.handleError(error, 'Unable to fetch users.'))
      );
  }

  createUser(payload: Partial<User> & { password: string }): Observable<User> {
    return this.api
      .post<ApiSuccessResponse<BackendUserDto>>('/api/admin/users', this.mapUserCreatePayload(payload))
      .pipe(
        map(response => this.mapBackendUser(response.data)),
        tap(created => {
          this.usersCache = [created, ...this.usersCache.filter(item => item.id !== created.id)];
        }),
        catchError(error => this.handleError(error, 'Unable to create user.'))
      );
  }

  updateUser(id: number, payload: Partial<User> & { password?: string }): Observable<User> {
    return this.api
      .put<ApiSuccessResponse<BackendUserDto>>(`/api/admin/users/${id}`, this.mapUserUpdatePayload(payload))
      .pipe(
        map(response => this.mapBackendUser(response.data)),
        tap(updated => {
          this.usersCache = this.usersCache.map(user => (user.id === updated.id ? updated : user));
        }),
        catchError(error => this.handleError(error, 'Unable to update user.'))
      );
  }

  deleteUser(id: number): Observable<void> {
    return this.api.delete<ApiSuccessResponse<null>>(`/api/admin/users/${id}`).pipe(
      tap(() => {
        this.usersCache = this.usersCache.filter(user => user.id !== id);
      }),
      map(() => void 0),
      catchError(error => this.handleError(error, 'Unable to delete user.'))
    );
  }

  getUsersSnapshot(): User[] {
    return this.usersCache.map(user => ({ ...user }));
  }

  listExercises(page = 1, perPage = 200): Observable<AdminExercisesResult> {
    return this.api
      .get<ApiSuccessResponse<BackendExerciseDto[]>>('/api/admin/exercises', {
        params: { page, per_page: perPage }
      })
      .pipe(
        map(response => {
          const exercises = response.data.map(exercise => this.mapBackendExercise(exercise));
          const pagination = this.extractPagination(response.meta);
          return { exercises, pagination };
        }),
        tap(result => {
          this.exercisesCache = result.exercises.map(item => ({ ...item }));
        }),
        catchError(error => this.handleError(error, 'Unable to fetch exercises.'))
      );
  }

  createExercise(payload: Partial<Exercise>): Observable<Exercise> {
    return this.api
      .post<ApiSuccessResponse<BackendExerciseDto>>('/api/admin/exercises', this.mapExercisePayload(payload))
      .pipe(
        map(response => this.mapBackendExercise(response.data)),
        tap(created => {
          this.exercisesCache = [created, ...this.exercisesCache.filter(item => item.id !== created.id)];
        }),
        catchError(error => this.handleError(error, 'Unable to create exercise.'))
      );
  }

  updateExercise(id: number, payload: Partial<Exercise>): Observable<Exercise> {
    return this.api
      .put<ApiSuccessResponse<BackendExerciseDto>>(`/api/admin/exercises/${id}`, this.mapExercisePayload(payload))
      .pipe(
        map(response => this.mapBackendExercise(response.data)),
        tap(updated => {
          this.exercisesCache = this.exercisesCache.map(exercise => (exercise.id === id ? updated : exercise));
        }),
        catchError(error => this.handleError(error, 'Unable to update exercise.'))
      );
  }

  deleteExercise(id: number): Observable<void> {
    return this.api.delete<ApiSuccessResponse<null>>(`/api/admin/exercises/${id}`).pipe(
      tap(() => {
        this.exercisesCache = this.exercisesCache.filter(exercise => exercise.id !== id);
      }),
      map(() => void 0),
      catchError(error => this.handleError(error, 'Unable to delete exercise.'))
    );
  }

  getExercisesSnapshot(): Exercise[] {
    return this.exercisesCache.map(exercise => ({ ...exercise }));
  }

  listMeals(page = 1, perPage = 200): Observable<AdminMealsResult> {
    return this.api
      .get<ApiSuccessResponse<BackendMealTemplateDto[]>>('/api/admin/meals', {
        params: { page, per_page: perPage }
      })
      .pipe(
        map(response => {
          const meals = response.data.map(meal => this.mapBackendMealTemplate(meal));
          const pagination = this.extractPagination(response.meta);
          return { meals, pagination };
        }),
        tap(result => {
          this.mealsCache = result.meals.map(item => ({ ...item }));
        }),
        catchError(error => this.handleError(error, 'Unable to fetch meals.'))
      );
  }

  createMeal(payload: Partial<Meal>): Observable<Meal> {
    return this.api
      .post<ApiSuccessResponse<BackendMealTemplateDto>>('/api/admin/meals', this.mapMealPayload(payload))
      .pipe(
        map(response => this.mapBackendMealTemplate(response.data)),
        tap(created => {
          this.mealsCache = [created, ...this.mealsCache.filter(item => item.id !== created.id)];
        }),
        catchError(error => this.handleError(error, 'Unable to create meal template.'))
      );
  }

  updateMeal(id: number, payload: Partial<Meal>): Observable<Meal> {
    return this.api
      .put<ApiSuccessResponse<BackendMealTemplateDto>>(`/api/admin/meals/${id}`, this.mapMealPayload(payload))
      .pipe(
        map(response => this.mapBackendMealTemplate(response.data)),
        tap(updated => {
          this.mealsCache = this.mealsCache.map(meal => (meal.id === id ? updated : meal));
        }),
        catchError(error => this.handleError(error, 'Unable to update meal template.'))
      );
  }

  deleteMeal(id: number): Observable<void> {
    return this.api.delete<ApiSuccessResponse<null>>(`/api/admin/meals/${id}`).pipe(
      tap(() => {
        this.mealsCache = this.mealsCache.filter(meal => meal.id !== id);
      }),
      map(() => void 0),
      catchError(error => this.handleError(error, 'Unable to delete meal template.'))
    );
  }

  getMealsSnapshot(): Meal[] {
    return this.mealsCache.map(meal => ({ ...meal }));
  }

  getStatistics(): Observable<AdminOverviewDto> {
    return this.api.get<ApiSuccessResponse<AdminOverviewDto>>('/api/admin/statistics').pipe(
      map(response => response.data),
      catchError(error => this.handleError(error, 'Unable to fetch admin statistics.'))
    );
  }

  private mapBackendUser(user: BackendUserDto): User {
    return {
      id: user.id,
      name: user.full_name,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      age: user.age ?? 0,
      sex: user.sex ?? 'male',
      height: user.height ?? 0,
      weight: user.weight ?? 0,
      goal: user.goal ?? 'maintain',
      activityLevel: user.activity_level ?? 'moderate',
      joinedAt: user.created_at,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
      active: true
    };
  }

  private mapUserCreatePayload(payload: Partial<User> & { password: string }): Record<string, unknown> {
    return {
      full_name: payload.fullName || payload.name,
      email: payload.email,
      password: payload.password,
      role: payload.role || 'user',
      age: payload.age,
      sex: payload.sex,
      height: payload.height,
      weight: payload.weight,
      goal: payload.goal,
      activity_level: payload.activityLevel
    };
  }

  private mapUserUpdatePayload(payload: Partial<User> & { password?: string }): Record<string, unknown> {
    return {
      full_name: payload.fullName || payload.name,
      email: payload.email,
      password: payload.password,
      role: payload.role,
      age: payload.age,
      sex: payload.sex,
      height: payload.height,
      weight: payload.weight,
      goal: payload.goal,
      activity_level: payload.activityLevel
    };
  }

  private mapBackendExercise(exercise: BackendExerciseDto): Exercise {
    const difficulty = exercise.difficulty || 'beginner';
    const muscleGroup = exercise.muscle_group || 'General';

    return {
      id: exercise.id,
      name: exercise.name,
      category: muscleGroup,
      level: difficulty,
      muscleGroup,
      description: exercise.instructions || '',
      equipment: exercise.equipment || undefined,
      difficulty,
      isActive: Boolean(exercise.is_active)
    };
  }

  private mapExercisePayload(payload: Partial<Exercise>): Record<string, unknown> {
    return {
      name: payload.name,
      muscle_group: payload.muscleGroup || payload.category,
      equipment: payload.equipment || null,
      difficulty: (payload.difficulty || payload.level || 'beginner') as 'beginner' | 'intermediate' | 'advanced',
      instructions: payload.description || null,
      is_active: payload.isActive ?? true
    };
  }

  private mapBackendMealTemplate(meal: BackendMealTemplateDto): Meal {
    return {
      id: meal.id,
      name: meal.name,
      category: meal.meal_type,
      calories: meal.calories,
      protein: meal.protein_grams,
      carbs: meal.carbs_grams,
      fat: meal.fat_grams,
      description: meal.ingredients || '',
      isActive: Boolean(meal.is_active)
    };
  }

  private mapMealPayload(payload: Partial<Meal>): Record<string, unknown> {
    return {
      name: payload.name,
      meal_type: payload.category,
      calories: payload.calories ?? 0,
      protein_grams: payload.protein ?? 0,
      carbs_grams: payload.carbs ?? 0,
      fat_grams: payload.fat ?? 0,
      ingredients: payload.description || null,
      is_active: payload.isActive ?? true
    };
  }

  private extractPagination(meta: Record<string, unknown> | undefined): PaginationMeta | undefined {
    const paginationRaw = meta?.['pagination'];
    if (!paginationRaw || typeof paginationRaw !== 'object') {
      return undefined;
    }

    const page = Number((paginationRaw as Record<string, unknown>)['page']);
    const perPage = Number((paginationRaw as Record<string, unknown>)['per_page']);
    const total = Number((paginationRaw as Record<string, unknown>)['total']);

    if (!Number.isFinite(page) || !Number.isFinite(perPage) || !Number.isFinite(total)) {
      return undefined;
    }

    return {
      page,
      per_page: perPage,
      total
    };
  }

  private handleError(error: unknown, fallbackMessage: string): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      const backendMessage = (error.error as { message?: string })?.message;
      return throwError(() => new Error(backendMessage || fallbackMessage));
    }

    return throwError(() => new Error(fallbackMessage));
  }
}

