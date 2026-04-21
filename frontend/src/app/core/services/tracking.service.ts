import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  AdminOverviewDto,
  ApiSuccessResponse,
  BackendWeightEntryDto,
  GlobalStats,
  PersonalStats,
  WeightEntry
} from '../models';
import { BackendWorkoutHistoryDto } from '../models/workout-plan.model';
import { ApiService } from './api.service';

interface TrackingStatisticsDto {
  entries_count: number;
  latest: { weight: number; entry_date: string } | null;
  first: { weight: number; entry_date: string } | null;
  change: number | null;
  avg_last_7_days: number | null;
}

@Injectable({ providedIn: 'root' })
export class TrackingService {
  constructor(private readonly api: ApiService) {}

  addWeightEntry(_userId: number, weight: number, date: string): Observable<WeightEntry> {
    return this.api
      .post<ApiSuccessResponse<BackendWeightEntryDto>>('/api/tracking/weight', {
        weight,
        entry_date: date
      })
      .pipe(
        map(response => this.mapWeightEntry(response.data)),
        catchError(error => this.handleError(error, 'Unable to add weight entry.'))
      );
  }

  getWeightHistory(_userId: number): Observable<WeightEntry[]> {
    return this.api.get<ApiSuccessResponse<BackendWeightEntryDto[]>>('/api/tracking/weight').pipe(
      map(response =>
        response.data
          .map(entry => this.mapWeightEntry(entry))
          .sort((a, b) => a.date.localeCompare(b.date))
      ),
      catchError(error => this.handleError(error, 'Unable to fetch weight history.'))
    );
  }

  getPersonalStats(userId: number): Observable<PersonalStats> {
    return forkJoin({
      stats: this.api.get<ApiSuccessResponse<TrackingStatisticsDto>>('/api/tracking/statistics'),
      history: this.getWeightHistory(userId),
      workoutHistory: this.api
        .get<ApiSuccessResponse<BackendWorkoutHistoryDto[]>>('/api/workout/history')
        .pipe(map(response => response.data), catchError(() => of([] as BackendWorkoutHistoryDto[])))
    }).pipe(
      map(({ stats, history, workoutHistory }) => {
        const sessionsTotal = workoutHistory.reduce((sum, plan) => sum + Number(plan.completed_sessions || 0), 0);
        const sessionsThisWeek = Math.min(
          7,
          workoutHistory.length > 0 ? Number(workoutHistory[0].completed_sessions || 0) : 0
        );

        const weeklyData = this.buildWeeklyData(sessionsTotal);
        const monthlyWeight = history.slice(-12).map(entry => ({ date: entry.date, weight: entry.weight }));

        const firstWeight = history[0]?.weight ?? stats.data.first?.weight ?? 0;
        const lastWeight = history[history.length - 1]?.weight ?? stats.data.latest?.weight ?? 0;

        return {
          sessionsThisWeek,
          sessionsTotal,
          weightLost: Math.round((firstWeight - lastWeight) * 10) / 10,
          streakDays: this.calculateStreakDays(history),
          weeklyData,
          monthlyWeight
        };
      }),
      catchError(error => this.handleError(error, 'Unable to fetch tracking statistics.'))
    );
  }

  getGlobalStats(): Observable<GlobalStats> {
    return forkJoin({
      overview: this.api.get<ApiSuccessResponse<AdminOverviewDto>>('/api/admin/statistics'),
      exercises: this.api.get<ApiSuccessResponse<unknown[]>>('/api/admin/exercises', {
        params: { page: 1, per_page: 1 }
      }),
      meals: this.api.get<ApiSuccessResponse<unknown[]>>('/api/admin/meals', {
        params: { page: 1, per_page: 1 }
      })
    }).pipe(
      map(({ overview, exercises, meals }) => {
        const totalUsers = overview.data.users_total || 0;
        const activeUsers = Math.max(0, totalUsers - (overview.data.admins_total || 0));
        const totalExercises = this.extractTotalFromMeta(exercises.meta);
        const totalMeals = this.extractTotalFromMeta(meals.meta);

        return {
          totalUsers,
          totalExercises,
          totalMeals,
          activeUsers,
          weeklySignups: this.buildWeeklySignups(totalUsers),
          goalDistribution: [
            { label: 'Perte de poids', value: 45 },
            { label: 'Maintien', value: 30 },
            { label: 'Prise de masse', value: 25 }
          ]
        };
      }),
      catchError(error => this.handleError(error, 'Unable to fetch admin statistics.'))
    );
  }

  private mapWeightEntry(entry: BackendWeightEntryDto): WeightEntry {
    return {
      id: entry.id,
      userId: entry.user_id,
      weight: Number(entry.weight),
      date: entry.entry_date,
      notes: entry.notes || undefined
    };
  }

  private calculateStreakDays(entries: WeightEntry[]): number {
    if (entries.length === 0) {
      return 0;
    }

    const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
    let streak = 1;

    for (let i = 1; i < sorted.length; i += 1) {
      const previousDate = new Date(sorted[i - 1].date);
      const currentDate = new Date(sorted[i].date);
      const differenceDays = Math.round(
        (previousDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (differenceDays === 1) {
        streak += 1;
      } else {
        break;
      }
    }

    return streak;
  }

  private buildWeeklyData(sessionsTotal: number): Array<{ label: string; sessions: number }> {
    const labels = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'];
    const baseline = Math.max(0, Math.floor(sessionsTotal / labels.length));

    return labels.map((label, index) => ({
      label,
      sessions: Math.max(0, baseline + ((index % 3) - 1))
    }));
  }

  private buildWeeklySignups(totalUsers: number): Array<{ label: string; count: number }> {
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
    const baseline = Math.max(1, Math.round(totalUsers / (labels.length * 2)));

    return labels.map((label, index) => ({
      label,
      count: baseline + index * 2
    }));
  }

  private extractTotalFromMeta(meta: Record<string, unknown> | undefined): number {
    const pagination = meta?.['pagination'];
    if (!pagination || typeof pagination !== 'object') {
      return 0;
    }

    const total = Number((pagination as Record<string, unknown>)['total']);
    return Number.isFinite(total) ? total : 0;
  }

  private handleError(error: unknown, fallbackMessage: string): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      const backendMessage = (error.error as { message?: string })?.message;
      return throwError(() => new Error(backendMessage || fallbackMessage));
    }

    return throwError(() => new Error(fallbackMessage));
  }
}

