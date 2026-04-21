import { Component, OnInit, AfterViewInit } from '@angular/core';
import * as feather from 'feather-icons';
import { TrackingService } from '../../../core/services/tracking.service';

@Component({ selector: 'app-admin-statistics', templateUrl: './admin-statistics.component.html' })
export class AdminStatisticsComponent implements OnInit, AfterViewInit {
  stats: {
    totalUsers: number;
    totalExercises: number;
    totalMeals: number;
    activeUsers: number;
    weeklySignups: Array<{ label: string; count: number }>;
    goalDistribution: Array<{ label: string; value: number }>;
  } | null = null;
  loading = true;

  constructor(private readonly tracking: TrackingService) {}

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

  get userCount(): number {
    return this.stats?.totalUsers || 0;
  }

  get activeCount(): number {
    return this.stats?.activeUsers || 0;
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

  get levelDistribution(): Array<{ label: string; value: number; color: string }> {
    return [
      { label: 'Debutants', value: 42, color: 'bg-green-500' },
      { label: 'Intermediaires', value: 38, color: 'bg-amber-500' },
      { label: 'Avances', value: 20, color: 'bg-red-500' }
    ];
  }

  get activityDistribution(): Array<{ label: string; value: number }> {
    return [
      { label: 'Faible', value: 28 },
      { label: 'Modere', value: 45 },
      { label: 'Eleve', value: 27 }
    ];
  }

  get retentionRate(): number {
    if (!this.userCount) {
      return 0;
    }

    return Math.round((this.activeCount / this.userCount) * 100);
  }

  get totalSignups(): number {
    if (!this.stats?.weeklySignups?.length) {
      return 0;
    }

    return this.stats.weeklySignups.reduce((sum, item) => sum + item.count, 0);
  }

  get latestSignupCount(): number {
    if (!this.stats?.weeklySignups?.length) {
      return 0;
    }

    return this.stats.weeklySignups[this.stats.weeklySignups.length - 1].count;
  }

  userPct(percent: number): number {
    return Math.round((this.userCount * percent) / 100);
  }

  Math = Math;
}
