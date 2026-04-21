import { Component, OnInit, AfterViewInit } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { TrackingService } from '../../../core/services/tracking.service';
import { SportProgramService } from '../../../core/services/sport-program.service';
import * as feather from 'feather-icons';

@Component({ selector: 'app-statistics', templateUrl: './statistics.component.html' })
export class StatisticsComponent implements OnInit, AfterViewInit {
  stats: any = null;
  program: any = null;
  loading = true;

  constructor(
    private auth: AuthService,
    private tracking: TrackingService,
    private sport: SportProgramService
  ) {}

  ngOnInit(): void {
    const uid = this.auth.currentUser?.id || 1;
    let loaded = 0;
    const checkDone = () => { if (++loaded >= 2) { this.loading = false; setTimeout(() => feather.replace(), 100); } };

    this.tracking.getPersonalStats(uid).subscribe(s => { this.stats = s; checkDone(); });
    this.sport.getCurrentProgram(uid).subscribe(p => { this.program = p; checkDone(); });
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 100); }

  get maxSessions(): number {
    if (!this.stats?.weeklyData) return 1;
    return Math.max(...this.stats.weeklyData.map((d: any) => d.sessions), 1);
  }

  barHeight(val: number): number { return Math.round((val / this.maxSessions) * 100); }

  get bmi(): number {
    const u = this.auth.currentUser;
    if (!u) return 0;
    const h = u.height / 100;
    return Math.round((u.weight / (h * h)) * 10) / 10;
  }

  get bmiCategory(): string { return this.sport.getBMICategory(this.bmi); }

  get doneSessions(): number { return this.program?.sessions.filter((s: any) => s.status === 'done').length || 0; }
  get totalProgramSessions(): number { return this.program?.sessions.length || 0; }

  Math = Math;

  get avgSessions(): string {
    if (!this.stats?.weeklyData) return '0';
    const total = this.stats.weeklyData.reduce((s: number, w: any) => s + w.sessions, 0);
    return (total / this.stats.weeklyData.length).toFixed(1);
  }

  get absWeightLost(): number {
    return Math.abs(this.stats?.weightLost || 0);
  }


  weightBarHeight(weight: number): number {
    const entries = this.stats?.monthlyWeight || [];
    if (!entries.length) return 20;
    const min = Math.min(...entries.map((e: any) => e.weight));
    const max = Math.max(...entries.map((e: any) => e.weight));
    const range = max - min || 1;
    return 20 + ((weight - min) / range) * 70;
  }

}
