import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { ApiSuccessResponse } from '../models';
import { AuthService } from './auth.service';
import { ApiService } from './api.service';
import {
  AiWorkoutGenerationPayload,
  BackendWorkoutHistoryDto,
  BackendWorkoutPlanDto,
  WorkoutExercise,
  WorkoutGenerateRequestDto,
  WorkoutPlan,
  WorkoutSession,
  WorkoutTrainingLevel
} from '../models/workout-plan.model';

@Injectable({ providedIn: 'root' })
export class WorkoutPlanService {
  private currentPlanSubject = new BehaviorSubject<WorkoutPlan | null>(null);
  readonly currentPlan$ = this.currentPlanSubject.asObservable();

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService
  ) {}

  generateWorkoutPlan(payload: AiWorkoutGenerationPayload): Observable<WorkoutPlan> {
    const request: WorkoutGenerateRequestDto = {
      goal: payload.goal,
      duration_weeks: this.inferDurationWeeks(payload.daysPerWeek),
      days_per_week: payload.daysPerWeek,
      training_level: payload.trainingLevel,
      session_duration: payload.sessionDuration,
      injuries_or_limitations: payload.injuriesOrLimitations,
      activity_level: payload.activityLevel,
      age: payload.age,
      sex: payload.sex,
      height: payload.height,
      weight: payload.weight,
      takes_creatine: payload.takesCreatine
    };

    return this.api.post<ApiSuccessResponse<BackendWorkoutPlanDto>>('/api/workout/generate', request).pipe(
      map(response => this.mapBackendPlan(response.data, payload)),
      tap(plan => this.currentPlanSubject.next(plan)),
      catchError(error => this.handleError(error, 'Unable to generate workout plan.'))
    );
  }

  getCurrentWorkoutPlan(_userId: number): Observable<WorkoutPlan | null> {
    return this.api.get<ApiSuccessResponse<BackendWorkoutPlanDto>>('/api/workout/current').pipe(
      map(response => this.mapBackendPlan(response.data)),
      tap(plan => this.currentPlanSubject.next(plan)),
      map(plan => this.clonePlan(plan)),
      catchError(error => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.currentPlanSubject.next(null);
          return of(null);
        }

        return this.handleError(error, 'Unable to fetch current workout plan.');
      })
    );
  }

  getWorkoutPlanHistory(_userId: number): Observable<WorkoutPlan[]> {
    return this.api.get<ApiSuccessResponse<BackendWorkoutHistoryDto[]>>('/api/workout/history').pipe(
      map(response => response.data.map(item => this.mapHistoryItem(item))),
      catchError(error => this.handleError(error, 'Unable to fetch workout history.'))
    );
  }

  markSessionDone(_planId: number, sessionId: number, _userId: number): Observable<void> {
    return this.api.patch<ApiSuccessResponse<{ session_id: number; is_completed: boolean }>>(
      `/api/workout/session/${sessionId}/complete`,
      {}
    ).pipe(
      tap(() => {
        const currentPlan = this.currentPlanSubject.value;
        if (!currentPlan) {
          return;
        }

        const updatedPlan: WorkoutPlan = {
          ...currentPlan,
          sessions: currentPlan.sessions.map(session =>
            session.id === sessionId
              ? { ...session, status: 'done', completedAt: new Date().toISOString() }
              : session
          )
        };
        this.currentPlanSubject.next(updatedPlan);
      }),
      map(() => void 0),
      catchError(error => this.handleError(error, 'Unable to update workout session status.'))
    );
  }

  private mapBackendPlan(dto: BackendWorkoutPlanDto, sourcePayload?: AiWorkoutGenerationPayload): WorkoutPlan {
    const sessions: WorkoutSession[] = dto.sessions.map(session => {
      const exercises: WorkoutExercise[] = session.exercises.map(exercise => ({
        id: exercise.id,
        name: exercise.exercise_name,
        description: '',
        level: sourcePayload?.trainingLevel || 'beginner',
        sets: exercise.sets,
        reps: exercise.reps,
        restSeconds: exercise.rest_seconds
      }));

      return {
        id: session.id,
        title: session.focus,
        day: this.formatDayName(session.session_date),
        duration: sourcePayload?.sessionDuration || 45,
        status: this.isCompleted(session.is_completed) ? 'done' : 'pending',
        type: session.focus,
        notes: session.notes || undefined,
        completedAt: session.completed_at || undefined,
        exercises
      };
    });

    const userId = this.auth.currentUser?.id || dto.user_id;
    const trainingLevel = sourcePayload?.trainingLevel || this.inferTrainingLevel(dto.duration_weeks);
    const inferredDaysPerWeek =
      sourcePayload?.daysPerWeek ||
      (dto.duration_weeks > 0 ? Math.max(1, Math.min(7, Math.round(sessions.length / dto.duration_weeks))) : 3);

    return {
      id: dto.id,
      userId,
      title: dto.title,
      bmi: this.calculateBmi(),
      goal: this.normalizeGoal(dto.goal),
      trainingLevel,
      daysPerWeek: inferredDaysPerWeek,
      sessionDuration: sourcePayload?.sessionDuration || 45,
      injuriesOrLimitations: sourcePayload?.injuriesOrLimitations || '',
      notes: `Generated by ${dto.generated_by}`,
      generatedAt: dto.created_at,
      sessions
    };
  }

  private mapHistoryItem(item: BackendWorkoutHistoryDto): WorkoutPlan {
    const totalSessions = Number(item.sessions_count || 0);
    const completedSessions = Number(item.completed_sessions || 0);
    const sessions: WorkoutSession[] = [];

    for (let i = 0; i < totalSessions; i += 1) {
      sessions.push({
        id: Number(`${item.id}${i + 1}`),
        title: `Session ${i + 1}`,
        day: `Day ${i + 1}`,
        duration: 45,
        status: i < completedSessions ? 'done' : 'pending',
        type: item.goal,
        exercises: []
      });
    }

    return {
      id: item.id,
      userId: this.auth.currentUser?.id || 0,
      title: item.title,
      bmi: this.calculateBmi(),
      goal: this.normalizeGoal(item.goal),
      trainingLevel: this.inferTrainingLevel(item.duration_weeks),
      daysPerWeek: Math.min(totalSessions, 7),
      sessionDuration: 45,
      injuriesOrLimitations: '',
      notes: `Generated by ${item.generated_by}`,
      generatedAt: item.created_at,
      sessions
    };
  }

  private isCompleted(value: boolean | number): boolean {
    return value === true || value === 1;
  }

  private inferTrainingLevel(durationWeeks: number): WorkoutTrainingLevel {
    if (durationWeeks >= 10) {
      return 'advanced';
    }

    if (durationWeeks >= 6) {
      return 'intermediate';
    }

    return 'beginner';
  }

  private inferDurationWeeks(daysPerWeek: number): number {
    if (daysPerWeek >= 5) {
      return 8;
    }

    if (daysPerWeek >= 4) {
      return 6;
    }

    return 4;
  }

  private normalizeGoal(goal: string): 'lose_weight' | 'maintain' | 'gain_muscle' {
    if (goal === 'lose_weight' || goal === 'maintain' || goal === 'gain_muscle') {
      return goal;
    }

    return this.auth.currentUser?.goal || 'maintain';
  }

  private formatDayName(dateValue: string): string {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleDateString('en-US', { weekday: 'long' });
  }

  private calculateBmi(): number {
    const user = this.auth.currentUser;
    if (!user || !user.height || !user.weight) {
      return 0;
    }

    const heightMeters = user.height / 100;
    if (!heightMeters) {
      return 0;
    }

    return Math.round((user.weight / (heightMeters * heightMeters)) * 10) / 10;
  }

  private handleError(error: unknown, fallbackMessage: string): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      const backendMessage = (error.error as { message?: string })?.message;
      return throwError(() => new Error(backendMessage || fallbackMessage));
    }

    return throwError(() => new Error(fallbackMessage));
  }

  private clonePlan(plan: WorkoutPlan): WorkoutPlan {
    return {
      ...plan,
      sessions: plan.sessions.map(session => ({
        ...session,
        exercises: session.exercises.map(exercise => ({ ...exercise }))
      }))
    };
  }
}
