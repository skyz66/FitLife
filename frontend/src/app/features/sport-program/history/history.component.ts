import { Component, OnInit, AfterViewInit } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { SportProgramService } from '../../../core/services/sport-program.service';
import { WorkoutSession } from '../../../core/models';
import * as feather from 'feather-icons';

@Component({
  selector: 'app-sport-history',
  templateUrl: './history.component.html',
})
export class SportHistoryComponent implements OnInit, AfterViewInit {
  sessions: WorkoutSession[] = [];
  filtered: WorkoutSession[] = [];
  loading = true;
  filterType = '';
  filterStatus = '';

  types = ['Force & Musculation', 'Cardio & Endurance', 'HIIT', 'Gainage & Core', 'Full Body'];

  constructor(private auth: AuthService, private sport: SportProgramService) {}

  ngOnInit(): void {
    const uid = this.auth.currentUser?.id || 1;
    this.sport.getSessionHistory(uid).subscribe(s => {
      this.sessions = s;
      this.filtered = s;
      this.loading = false;
      setTimeout(() => feather.replace(), 100);
    });
  }

  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 100); }

  applyFilters(): void {
    this.filtered = this.sessions.filter(s => {
      const typeMatch = !this.filterType || s.type === this.filterType;
      const statusMatch = !this.filterStatus || s.status === this.filterStatus;
      return typeMatch && statusMatch;
    });
  }

  typeIcon(type: string): string {
    const icons: any = { 'Force & Musculation': '🏋️', 'Cardio & Endurance': '🏃', 'HIIT': '⚡', 'Gainage & Core': '🧘', 'Full Body': '💪' };
    return icons[type] || '🏅';
  }

  get totalDone(): number { return this.sessions.filter(s => s.status === 'done').length; }
  get totalMinutes(): number { return this.sessions.filter(s => s.status === 'done').reduce((sum, s) => sum + s.duration, 0); }
}
