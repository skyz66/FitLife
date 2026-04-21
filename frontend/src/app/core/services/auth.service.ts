import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import {
  ActivityLevel,
  ApiSuccessResponse,
  BackendUserDto,
  Goal,
  LoginResponseDto,
  ProfileUpdateRequestDto,
  RegisterPayload,
  RegisterRequestDto,
  Sex,
  User
} from '../models';
import { ApiService } from './api.service';
import { TokenStorageService } from './token-storage.service';
import { AdminService } from './admin.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject: BehaviorSubject<User | null>;
  readonly currentUser$: Observable<User | null>;
  private usersCache: User[] = [];

  constructor(
    private readonly api: ApiService,
    private readonly tokenStorage: TokenStorageService,
    private readonly adminService: AdminService,
    private readonly router: Router
  ) {
    this.currentUserSubject = new BehaviorSubject<User | null>(this.tokenStorage.getUser());
    this.currentUser$ = this.currentUserSubject.asObservable();
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  get isLoggedIn(): boolean {
    return this.currentUser !== null && this.tokenStorage.getToken() !== null;
  }

  get isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  get isUser(): boolean {
    return this.currentUser?.role === 'user';
  }

  login(email: string, password: string): Observable<User> {
    return this.api
      .post<ApiSuccessResponse<LoginResponseDto>>('/api/auth/login', {
        email: email.trim().toLowerCase(),
        password
      })
      .pipe(
        map(response => response.data),
        map(data => ({
          token: data.token,
          user: this.mapBackendUserToUser(data.user)
        })),
        tap(session => this.persistSession(session.token, session.user)),
        map(session => session.user),
        catchError(error => this.handleError(error, 'Unable to login.'))
      );
  }

  register(payload: RegisterPayload): Observable<User> {
    const body: RegisterRequestDto = {
      full_name: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      age: payload.age,
      sex: payload.sex,
      height: payload.height,
      weight: payload.weight,
      goal: payload.goal,
      activity_level: payload.activityLevel
    };

    return this.api.post<ApiSuccessResponse<LoginResponseDto>>('/api/auth/register', body).pipe(
      map(response => response.data),
      map(data => ({
        token: data.token,
        user: this.mapBackendUserToUser(data.user)
      })),
      tap(session => this.persistSession(session.token, session.user)),
      map(session => session.user),
      catchError(error => this.handleError(error, 'Unable to register.'))
    );
  }

  forgotPassword(email: string): Observable<void> {
    return this.api
      .post<ApiSuccessResponse<{ status: string }>>('/api/auth/forgot-password', {
        email: email.trim().toLowerCase()
      })
      .pipe(
        map(() => void 0),
        catchError(error => this.handleError(error, 'Unable to process forgot-password request.'))
      );
  }

  updateProfile(data: Partial<User>): Observable<User> {
    const payload = this.mapProfileUpdatePayload(data);

    return this.api.put<ApiSuccessResponse<BackendUserDto>>('/api/profile', payload).pipe(
      map(response => this.mapBackendUserToUser(response.data, this.currentUser || undefined)),
      tap(user => this.persistUser(user)),
      map(user => {
        this.usersCache = this.usersCache.map(item => (item.id === user.id ? user : item));
        return user;
      }),
      catchError(error => this.handleError(error, 'Unable to update profile.'))
    );
  }

  logout(): void {
    this.tokenStorage.clear();
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  getAllUsers(): User[] {
    if (this.usersCache.length === 0 && this.isAdmin) {
      this.adminService.listUsers(1, 200).subscribe({
        next: result => {
          this.usersCache = result.users.map(user => ({ ...user }));
        }
      });
    }

    return this.usersCache.map(user => ({ ...user }));
  }

  refreshUsers(page = 1, perPage = 200): Observable<User[]> {
    return this.adminService.listUsers(page, perPage).pipe(
      map(result => result.users),
      tap(users => {
        this.usersCache = users.map(user => ({ ...user }));
      }),
      catchError(error => this.handleError(error, 'Unable to refresh users.'))
    );
  }

  getUserById(id: number): User | undefined {
    return this.getAllUsers().find(user => user.id === id);
  }

  deleteUser(id: number): Observable<void> {
    return this.adminService.deleteUser(id).pipe(
      tap(() => {
        this.usersCache = this.usersCache.filter(user => user.id !== id);
      }),
      catchError(error => this.handleError(error, 'Unable to delete user.'))
    );
  }

  toggleUserStatus(id: number): Observable<User> {
    const existing = this.usersCache.find(user => user.id === id);
    if (!existing) {
      return throwError(() => new Error('User not found.'));
    }

    const updated = { ...existing, active: !existing.active };
    this.usersCache = this.usersCache.map(user => (user.id === id ? updated : user));

    return of(updated);
  }

  private persistSession(token: string, user: User): void {
    this.tokenStorage.setToken(token);
    this.persistUser(user);
  }

  private persistUser(user: User): void {
    this.tokenStorage.setUser(user);
    this.currentUserSubject.next({ ...user });
  }

  private mapBackendUserToUser(user: BackendUserDto, current?: User): User {
    return {
      id: user.id,
      name: user.full_name,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      age: user.age ?? current?.age ?? 0,
      sex: user.sex ?? current?.sex ?? 'male',
      height: user.height ?? current?.height ?? 0,
      weight: user.weight ?? current?.weight ?? 0,
      goal: (user.goal ?? current?.goal ?? 'maintain') as Goal,
      activityLevel: (user.activity_level ?? current?.activityLevel ?? 'moderate') as ActivityLevel,
      joinedAt: user.created_at || current?.joinedAt,
      createdAt: user.created_at || current?.createdAt,
      updatedAt: user.updated_at || current?.updatedAt,
      active: current?.active ?? true
    };
  }

  private mapProfileUpdatePayload(data: Partial<User>): ProfileUpdateRequestDto {
    const payload: ProfileUpdateRequestDto = {};

    if (typeof data.fullName === 'string' || typeof data.name === 'string') {
      payload.full_name = (data.fullName || data.name || '').trim();
    }

    if (typeof data.age === 'number') {
      payload.age = data.age;
    }

    if (typeof data.sex === 'string') {
      payload.sex = data.sex as Sex;
    }

    if (typeof data.height === 'number') {
      payload.height = data.height;
    }

    if (typeof data.weight === 'number') {
      payload.weight = data.weight;
    }

    if (typeof data.goal === 'string') {
      payload.goal = data.goal as Goal;
    }

    if (typeof data.activityLevel === 'string') {
      payload.activity_level = data.activityLevel as ActivityLevel;
    }

    return payload;
  }

  private handleError(error: unknown, fallbackMessage: string): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      const backendMessage = (error.error as { message?: string })?.message;
      return throwError(() => new Error(backendMessage || fallbackMessage));
    }

    return throwError(() => new Error(fallbackMessage));
  }
}
