import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import {
  ActivityLevel,
  ApiSuccessResponse,
  BackendUserDto,
  Goal,
  ProfileUpdateRequestDto,
  Sex,
  User
} from '../models';
import { ApiService } from './api.service';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  constructor(
    private readonly api: ApiService,
    private readonly tokenStorage: TokenStorageService
  ) {}

  getProfile(): Observable<User | null> {
    return this.api.get<ApiSuccessResponse<BackendUserDto>>('/api/profile').pipe(
      map(response => this.mapBackendUser(response.data, this.tokenStorage.getUser() || undefined)),
      tap(user => this.tokenStorage.setUser(user)),
      catchError(error => this.handleError(error, 'Unable to load profile.'))
    );
  }

  updateProfile(data: Partial<User>): Observable<User> {
    const payload = this.mapUpdatePayload(data);

    return this.api.put<ApiSuccessResponse<BackendUserDto>>('/api/profile', payload).pipe(
      map(response => this.mapBackendUser(response.data, this.tokenStorage.getUser() || undefined)),
      tap(user => this.tokenStorage.setUser(user)),
      catchError(error => this.handleError(error, 'Unable to update profile.'))
    );
  }

  private mapBackendUser(user: BackendUserDto, current?: User): User {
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

  private mapUpdatePayload(data: Partial<User>): ProfileUpdateRequestDto {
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

