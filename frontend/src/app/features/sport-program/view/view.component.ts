import { AfterViewInit, Component, OnInit } from '@angular/core';
import * as feather from 'feather-icons';
import { WorkoutPlan, WorkoutSession } from '../../../core/models/workout-plan.model';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { WorkoutPlanService } from '../../../core/services/workout-plan.service';

@Component({ selector: 'app-sport-view', templateUrl: './view.component.html' })
export class SportViewComponent implements OnInit, AfterViewInit {
  program: WorkoutPlan | null = null;
  loading = true;
  selectedSession: WorkoutSession | null = null;
  markingDone: number | null = null;

  constructor(
    private auth: AuthService,
    private workoutPlanService: WorkoutPlanService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    const userId = this.auth.currentUser?.id || 1;
    this.workoutPlanService.getCurrentWorkoutPlan(userId).subscribe(plan => {
      this.program = plan;
      this.loading = false;
      setTimeout(() => feather.replace(), 100);
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => feather.replace(), 100);
  }

  selectSession(session: WorkoutSession): void {
    this.selectedSession = this.selectedSession?.id === session.id ? null : session;
    setTimeout(() => feather.replace(), 50);
  }

  markDone(session: WorkoutSession): void {
    if (session.status === 'done' || !this.program) {
      return;
    }

    this.markingDone = session.id;
    const userId = this.auth.currentUser?.id || 1;

    this.workoutPlanService.markSessionDone(this.program.id, session.id, userId).subscribe(() => {
      session.status = 'done';
      this.markingDone = null;
      this.toast.success(`Session "${session.title}" marked as done`);
    });
  }

  get doneSessions(): number {
    return this.program?.sessions.filter(session => session.status === 'done').length || 0;
  }

  get totalSessions(): number {
    return this.program?.sessions.length || 0;
  }

  get progress(): number {
    return this.totalSessions ? Math.round((this.doneSessions / this.totalSessions) * 100) : 0;
  }

  typeIcon(type: string): string {
    const icons: Record<string, string> = {
      'Upper Body Strength': '???',
      'Lower Body Strength': '??',
      'Hypertrophy Focus': '??',
      'Core and Accessory': '??',
      'Cardio Conditioning': '??',
      'Full Body Circuit': '?',
      'HIIT Blast': '??',
      'Core Stability': '??',
      'Strength Maintenance': '???',
      'Cardio Endurance': '??',
      'Mobility and Core': '??',
      'Functional Full Body': '??'
    };

    return icons[type] || '??';
  }

  levelColor(level: string): string {
    const classes: Record<string, string> = {
      beginner: 'bg-green-100 text-green-700',
      intermediate: 'bg-amber-100 text-amber-700',
      advanced: 'bg-red-100 text-red-700'
    };

    return classes[level] || classes['beginner'];
  }
}
