import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import {
  Exercise,
  ProgramGenerationForm,
  SportProgram,
  User,
  WorkoutSession
} from '../models';
import { AdminService } from './admin.service';
import { AuthService } from './auth.service';
import { WorkoutPlanService } from './workout-plan.service';
import { AiWorkoutGenerationPayload, WorkoutTrainingLevel } from '../models/workout-plan.model';

@Injectable({ providedIn: 'root' })
export class SportProgramService {
  private exercisesCache: Exercise[] = [];

  constructor(
    private readonly workoutPlans: WorkoutPlanService,
    private readonly adminService: AdminService,
    private readonly auth: AuthService
  ) {}

  calculateBMI(weight: number, height: number): number {
    const heightMeters = height / 100;
    if (!heightMeters) {
      return 0;
    }

    return Math.round((weight / (heightMeters * heightMeters)) * 10) / 10;
  }

  getBMICategory(bmi: number): string {
    if (bmi < 18.5) {
      return 'Insuffisance ponderale';
    }

    if (bmi < 25) {
      return 'Poids normal';
    }

    if (bmi < 30) {
      return 'Surpoids';
    }

    return 'Obesite';
  }

  generateProgram(userId: number, form: ProgramGenerationForm, bmi: number): Observable<SportProgram> {
    const user = this.resolveUser(userId);
    const payload: AiWorkoutGenerationPayload = {
      userId,
      age: user.age,
      sex: this.normalizeWorkoutSex(user.sex),
      height: user.height,
      weight: user.weight,
      goal: this.normalizeGoal(form.goal, user.goal),
      activityLevel: user.activityLevel,
      trainingLevel: this.normalizeTrainingLevel(form.level),
      daysPerWeek: Number(form.daysPerWeek),
      sessionDuration: Number(form.sessionDuration),
      injuriesOrLimitations: form.constraints || '',
      takesCreatine: Boolean(form.takesCreatine)
    };

    return this.workoutPlans.generateWorkoutPlan(payload).pipe(
      map(plan => this.mapWorkoutPlanToSportProgram(plan, bmi))
    );
  }

  getCurrentProgram(userId: number): Observable<SportProgram | null> {
    const user = this.resolveUser(userId);
    const bmi = this.calculateBMI(user.weight, user.height);

    return this.workoutPlans.getCurrentWorkoutPlan(userId).pipe(
      map(plan => (plan ? this.mapWorkoutPlanToSportProgram(plan, bmi) : null))
    );
  }

  markSessionDone(programId: number, sessionId: number, userId: number): Observable<void> {
    return this.workoutPlans.markSessionDone(programId, sessionId, userId);
  }

  getSessionHistory(userId: number): Observable<WorkoutSession[]> {
    return this.workoutPlans.getWorkoutPlanHistory(userId).pipe(
      map(plans =>
        plans
          .flatMap(plan => plan.sessions)
          .map(session => ({
            id: session.id,
            title: session.title,
            day: this.toFrenchDay(session.day),
            duration: session.duration,
            status: session.status,
            type: session.type,
            exercises: session.exercises.map(exercise => ({
              id: exercise.id,
              name: exercise.name,
              category: session.type,
              level: exercise.level,
              muscleGroup: exercise.muscleGroup || 'General',
              description: exercise.description || '',
              sets: exercise.sets,
              reps: typeof exercise.reps === 'number' ? exercise.reps : undefined,
              duration: exercise.duration,
              restSeconds: exercise.restSeconds
            }))
          }))
      ),
      catchError(() => of([]))
    );
  }

  getAllExercises(): Observable<Exercise[]> {
    return this.adminService.listExercises(1, 500).pipe(
      map(result => result.exercises),
      tap(exercises => {
        this.exercisesCache = exercises.map(exercise => ({ ...exercise }));
      }),
      map(exercises => exercises.map(exercise => ({ ...exercise })))
    );
  }

  getExercisesSync(): Exercise[] {
    return this.exercisesCache.map(exercise => ({ ...exercise }));
  }

  createExercise(exercise: Partial<Exercise>): Observable<Exercise> {
    return this.adminService.createExercise(exercise).pipe(
      tap(created => {
        this.exercisesCache = [created, ...this.exercisesCache.filter(item => item.id !== created.id)];
      })
    );
  }

  updateExercise(id: number, data: Partial<Exercise>): Observable<Exercise> {
    return this.adminService.updateExercise(id, data).pipe(
      tap(updated => {
        this.exercisesCache = this.exercisesCache.map(exercise => (exercise.id === id ? updated : exercise));
      })
    );
  }

  deleteExercise(id: number): Observable<void> {
    return this.adminService.deleteExercise(id).pipe(
      tap(() => {
        this.exercisesCache = this.exercisesCache.filter(exercise => exercise.id !== id);
      })
    );
  }

  private mapWorkoutPlanToSportProgram(
    plan: import('../models/workout-plan.model').WorkoutPlan,
    bmi: number
  ): SportProgram {
    return {
      id: plan.id,
      userId: plan.userId,
      bmi,
      goal: plan.goal,
      level: plan.trainingLevel,
      daysPerWeek: plan.daysPerWeek,
      createdAt: plan.generatedAt,
      sessions: plan.sessions.map(session => ({
        id: session.id,
        title: session.title,
        day: this.toFrenchDay(session.day),
        duration: session.duration,
        status: session.status,
        type: session.type,
        exercises: session.exercises.map(exercise => ({
          id: exercise.id,
          name: exercise.name,
          category: session.type,
          level: exercise.level,
          muscleGroup: exercise.muscleGroup || 'General',
          description: exercise.description || '',
          sets: exercise.sets,
          reps: typeof exercise.reps === 'number' ? exercise.reps : undefined,
          duration: exercise.duration,
          restSeconds: exercise.restSeconds
        }))
      }))
    };
  }

  private resolveUser(userId: number): User {
    const currentUser = this.auth.currentUser;
    if (currentUser && currentUser.id === userId) {
      return currentUser;
    }

    return (
      currentUser || {
        id: userId,
        name: 'User',
        email: '',
        role: 'user',
        age: 25,
        sex: 'male',
        height: 175,
        weight: 75,
        goal: 'maintain',
        activityLevel: 'moderate'
      }
    );
  }

  private normalizeTrainingLevel(level: string): WorkoutTrainingLevel {
    if (level === 'advanced') {
      return 'advanced';
    }

    if (level === 'intermediate') {
      return 'intermediate';
    }

    return 'beginner';
  }

  private normalizeGoal(goal: string, fallback: User['goal']): User['goal'] {
    if (goal === 'lose_weight' || goal === 'maintain' || goal === 'gain_muscle') {
      return goal;
    }

    return fallback;
  }

  private normalizeWorkoutSex(sex: User['sex']): 'male' | 'female' {
    return sex === 'female' ? 'female' : 'male';
  }

  private toFrenchDay(day: string): string {
    const map: Record<string, string> = {
      Monday: 'Lundi',
      Tuesday: 'Mardi',
      Wednesday: 'Mercredi',
      Thursday: 'Jeudi',
      Friday: 'Vendredi',
      Saturday: 'Samedi',
      Sunday: 'Dimanche'
    };

    return map[day] || day;
  }
}
