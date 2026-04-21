import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { WorkoutExercise, WorkoutPlan, WorkoutSession } from '../../../core/models/workout-plan.model';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { WorkoutPlanService } from '../../../core/services/workout-plan.service';

interface DaySessionGroup {
  day: string;
  sessions: WorkoutSession[];
}

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

@Component({
  selector: 'app-workout-program-view',
  templateUrl: './workout-program-view.component.html'
})
export class WorkoutProgramViewComponent implements OnInit {
  program: WorkoutPlan | null = null;
  loading = true;
  errorMessage = '';
  dayGroups: DaySessionGroup[] = [];
  private updatingSessionIds = new Set<number>();

  constructor(
    private auth: AuthService,
    private workoutPlanService: WorkoutPlanService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCurrentPlan();
  }

  get completedSessionsCount(): number {
    return this.program?.sessions.filter(session => session.status === 'done').length || 0;
  }

  get totalSessionsCount(): number {
    return this.program?.sessions.length || 0;
  }

  get completionPercentage(): number {
    if (!this.totalSessionsCount) {
      return 0;
    }

    return Math.round((this.completedSessionsCount / this.totalSessionsCount) * 100);
  }

  get goalLabel(): string {
    const value = this.program?.goal || '';
    return value.replace('_', ' ');
  }

  markSessionCompleted(session: WorkoutSession): void {
    if (!this.program || session.status === 'done' || this.updatingSessionIds.has(session.id)) {
      return;
    }

    const userId = this.auth.currentUser?.id || 1;
    this.updatingSessionIds.add(session.id);

    this.workoutPlanService
      .markSessionDone(this.program.id, session.id, userId)
      .pipe(finalize(() => this.updatingSessionIds.delete(session.id)))
      .subscribe({
        next: () => {
          session.status = 'done';
          session.completedAt = new Date().toISOString();
          this.toast.success('Session marked as completed');
        },
        error: () => {
          this.toast.error('Unable to update session status');
        }
      });
  }

  isSessionUpdating(sessionId: number): boolean {
    return this.updatingSessionIds.has(sessionId);
  }

  exerciseMetadata(exercise: WorkoutExercise): string[] {
    const metadata: string[] = [];

    if (exercise.sets) {
      metadata.push(`${exercise.sets} sets`);
    }

    if (exercise.reps) {
      metadata.push(`${exercise.reps} reps`);
    }

    if (exercise.restSeconds) {
      metadata.push(`${exercise.restSeconds}s rest`);
    }

    if (exercise.duration) {
      metadata.push(`${exercise.duration}s duration`);
    }

    return metadata;
  }

  goToGenerate(): void {
    this.router.navigate(['/sport-program/generate']);
  }

  trackDay(_index: number, group: DaySessionGroup): string {
    return group.day;
  }

  trackSession(_index: number, session: WorkoutSession): number {
    return session.id;
  }

  private loadCurrentPlan(): void {
    const userId = this.auth.currentUser?.id || 1;
    this.loading = true;
    this.errorMessage = '';

    this.workoutPlanService.getCurrentWorkoutPlan(userId).subscribe({
      next: plan => {
        this.program = plan;
        this.dayGroups = this.groupSessionsByDay(plan?.sessions || []);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Unable to load the current workout plan.';
      }
    });
  }

  private groupSessionsByDay(sessions: WorkoutSession[]): DaySessionGroup[] {
    const groups = new Map<string, WorkoutSession[]>();

    for (const session of sessions) {
      if (!groups.has(session.day)) {
        groups.set(session.day, []);
      }

      groups.get(session.day)!.push(session);
    }

    return [...groups.entries()]
      .sort((a, b) => DAY_ORDER.indexOf(a[0]) - DAY_ORDER.indexOf(b[0]))
      .map(([day, groupedSessions]) => ({ day, sessions: groupedSessions }));
  }
}
