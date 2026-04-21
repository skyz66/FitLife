import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { WorkoutPlan } from '../../../core/models/workout-plan.model';
import { AuthService } from '../../../core/services/auth.service';
import { WorkoutPlanService } from '../../../core/services/workout-plan.service';

type CompletionStatus = 'not_started' | 'in_progress' | 'completed';

interface WorkoutHistoryItem {
  plan: WorkoutPlan;
  completedSessions: number;
  totalSessions: number;
  completionPercentage: number;
  completionStatus: CompletionStatus;
}

@Component({
  selector: 'app-workout-program-history',
  templateUrl: './workout-program-history.component.html'
})
export class WorkoutProgramHistoryComponent implements OnInit {
  historyItems: WorkoutHistoryItem[] = [];
  loading = true;
  errorMessage = '';

  constructor(
    private auth: AuthService,
    private workoutPlanService: WorkoutPlanService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  get totalPlans(): number {
    return this.historyItems.length;
  }

  get completedPlansCount(): number {
    return this.historyItems.filter(item => item.completionStatus === 'completed').length;
  }

  get inProgressPlansCount(): number {
    return this.historyItems.filter(item => item.completionStatus === 'in_progress').length;
  }

  completionLabel(status: CompletionStatus): string {
    const labels: Record<CompletionStatus, string> = {
      not_started: 'Not Started',
      in_progress: 'In Progress',
      completed: 'Completed'
    };

    return labels[status];
  }

  completionBadgeClass(status: CompletionStatus): string {
    const classes: Record<CompletionStatus, string> = {
      not_started: 'bg-zinc-100 text-zinc-700',
      in_progress: 'bg-amber-100 text-amber-700',
      completed: 'bg-green-100 text-green-700'
    };

    return classes[status];
  }

  completedSessionTitles(plan: WorkoutPlan): string[] {
    return plan.sessions.filter(session => session.status === 'done').map(session => session.title);
  }

  openGenerate(): void {
    this.router.navigate(['/sport-program/generate']);
  }

  trackByPlan(_index: number, item: WorkoutHistoryItem): number {
    return item.plan.id;
  }

  private loadHistory(): void {
    const userId = this.auth.currentUser?.id || 1;
    this.loading = true;
    this.errorMessage = '';

    this.workoutPlanService.getWorkoutPlanHistory(userId).subscribe({
      next: plans => {
        this.historyItems = plans.map(plan => this.toHistoryItem(plan));
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Unable to load workout history.';
      }
    });
  }

  private toHistoryItem(plan: WorkoutPlan): WorkoutHistoryItem {
    const totalSessions = plan.sessions.length;
    const completedSessions = plan.sessions.filter(session => session.status === 'done').length;
    const completionPercentage = totalSessions ? Math.round((completedSessions / totalSessions) * 100) : 0;

    let completionStatus: CompletionStatus = 'not_started';
    if (completedSessions === totalSessions && totalSessions > 0) {
      completionStatus = 'completed';
    } else if (completedSessions > 0) {
      completionStatus = 'in_progress';
    }

    return {
      plan,
      completedSessions,
      totalSessions,
      completionPercentage,
      completionStatus
    };
  }
}
