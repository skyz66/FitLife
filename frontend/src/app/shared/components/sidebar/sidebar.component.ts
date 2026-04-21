import { Component, OnInit, Input } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { User } from '../../../core/models';
import { filter } from 'rxjs/operators';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  badge?: number;
}

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent implements OnInit {
  @Input() collapsed = false;
  currentUser: User | null = null;
  currentRoute = '';
  isDark = false;
  mobileOpen = false;

  userNav: NavItem[] = [
    { label: 'Dashboard', icon: 'grid', route: '/dashboard' },
    { label: 'Mon Profil', icon: 'user', route: '/profile' },
    { label: 'Programme Sportif', icon: 'activity', route: '/sport-program/view' },
    { label: 'Plan Nutritionnel', icon: 'coffee', route: '/nutrition/view' },
    { label: 'Suivi du Poids', icon: 'trending-up', route: '/tracking/weight' },
    { label: 'Statistiques', icon: 'bar-chart-2', route: '/tracking/statistics' },
  ];

  adminNav: NavItem[] = [
    { label: 'Dashboard', icon: 'grid', route: '/admin' },
    { label: 'Utilisateurs', icon: 'users', route: '/admin/users' },
    { label: 'Exercices', icon: 'zap', route: '/admin/exercises' },
    { label: 'Aliments', icon: 'coffee', route: '/admin/meals' },
    { label: 'Statistiques', icon: 'pie-chart', route: '/admin/statistics' },
  ];

  get navItems(): NavItem[] {
    return this.currentUser?.role === 'admin' ? this.adminNav : this.userNav;
  }

  constructor(
    private auth: AuthService,
    private theme: ThemeService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.auth.currentUser$.subscribe(u => this.currentUser = u);
    this.theme.darkMode$.subscribe(d => this.isDark = d);
    this.router.events.pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: any) => { this.currentRoute = e.url; this.mobileOpen = false; });
    this.currentRoute = this.router.url;
  }

  isActive(route: string): boolean { return this.currentRoute.startsWith(route); }
  toggleTheme(): void { this.theme.toggle(); }
  logout(): void { this.auth.logout(); }
  toggleMobile(): void { this.mobileOpen = !this.mobileOpen; }

  getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  getBMI(): string {
    if (!this.currentUser) return '';
    const h = this.currentUser.height / 100;
    return (this.currentUser.weight / (h * h)).toFixed(1);
  }
}
