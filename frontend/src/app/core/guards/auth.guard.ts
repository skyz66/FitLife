import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    if (!this.auth.isLoggedIn) {
      this.router.navigate(['/login']);
      return false;
    }
    const role = route.data['role'];
    if (role === 'admin' && !this.auth.isAdmin) {
      this.router.navigate(['/dashboard']);
      return false;
    }
    if (role === 'user' && !this.auth.isUser) {
      this.router.navigate(['/admin']);
      return false;
    }
    return true;
  }
}
