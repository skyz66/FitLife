import { Component, OnInit, AfterViewInit } from '@angular/core';
import * as feather from 'feather-icons';
import { User } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { TrackingService } from '../../../core/services/tracking.service';

@Component({ selector: 'app-admin-dashboard', templateUrl: './admin-dashboard.component.html' })
export class AdminDashboardComponent implements OnInit, AfterViewInit {
  stats: {
    totalUsers: number;
    totalExercises: number;
    totalMeals: number;
    activeUsers: number;
    weeklySignups: Array<{ label: string; count: number }>;
    goalDistribution: Array<{ label: string; value: number }>;
  } | null = null;
  loading = true;
  recentUsers: User[] = [];

  constructor(
    private readonly tracking: TrackingService,
    private readonly auth: AuthService
  ) {}

  ngOnInit(): void {
    this.tracking.getGlobalStats().subscribe({
      next: stats => {
        this.stats = stats;
        this.loading = false;
        setTimeout(() => feather.replace(), 100);
      },
      error: () => {
        this.stats = {
          totalUsers: 0,
          totalExercises: 0,
          totalMeals: 0,
          activeUsers: 0,
          weeklySignups: [],
          goalDistribution: []
        };
        this.loading = false;
        setTimeout(() => feather.replace(), 100);
      }
    });

    this.auth.refreshUsers(1, 10).subscribe({
      next: users => {
        this.recentUsers = users.slice(0, 5);
      },
      error: () => {
        this.recentUsers = [];
      }
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => feather.replace(), 100);
  }

  get exerciseCount(): number {
    return this.stats?.totalExercises || 0;
  }

  get mealCount(): number {
    return this.stats?.totalMeals || 0;
  }

  get maxSignups(): number {
    if (!this.stats?.weeklySignups?.length) {
      return 1;
    }

    return Math.max(...this.stats.weeklySignups.map(item => item.count), 1);
  }

  barH(value: number): number {
    return Math.round((value / this.maxSignups) * 100);
  }
}
