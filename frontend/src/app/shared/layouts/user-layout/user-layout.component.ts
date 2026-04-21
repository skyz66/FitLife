import { Component, OnInit, AfterViewInit } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models';
import * as feather from 'feather-icons';

@Component({
  selector: 'app-user-layout',
  template: `
    <div class="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-950">
      <app-sidebar class="flex-shrink-0"></app-sidebar>
      <div class="flex-1 flex flex-col overflow-hidden">
        <!-- Top bar -->
        <header class="h-16 bg-white dark:bg-surface-900 border-b border-surface-100 dark:border-surface-800 flex items-center px-6 gap-4 flex-shrink-0">
          <button (click)="openSidebar()" class="lg:hidden p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800">
            <i data-feather="menu" class="w-5 h-5"></i>
          </button>
          <div class="flex-1"></div>
          <div class="flex items-center gap-3">
            <span class="text-sm text-zinc-500 dark:text-zinc-400 hidden sm:block">Bonjour, <strong class="text-zinc-800 dark:text-zinc-200">{{ firstName }}</strong></span>
            <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-bold">
              {{ getInitials(user?.name || 'U') }}
            </div>
          </div>
        </header>
        <!-- Main content -->
        <main class="flex-1 overflow-y-auto p-6">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
    <app-toast></app-toast>
  `,
})
export class UserLayoutComponent implements OnInit, AfterViewInit {
  user: User | null = null;
  constructor(private auth: AuthService) {}
  ngOnInit(): void { this.auth.currentUser$.subscribe(u => this.user = u); }
  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 100); }
  getInitials(name: string): string { return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2); }
  openSidebar(): void { document.getElementById('sidebar-toggle')?.click(); }

  get firstName(): string { return this.user?.name?.split(' ')[0] || ''; }
}
