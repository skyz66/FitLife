import { Injectable } from '@angular/core';
import { User } from '../models';

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly tokenKey = 'fitlife_access_token';
  private readonly userKey = 'fitlife_current_user';

  getToken(): string | null {
    return this.safeGet(this.tokenKey);
  }

  setToken(token: string): void {
    this.safeSet(this.tokenKey, token);
  }

  getUser(): User | null {
    const rawUser = this.safeGet(this.userKey);
    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as User;
    } catch {
      this.safeRemove(this.userKey);
      return null;
    }
  }

  setUser(user: User): void {
    this.safeSet(this.userKey, JSON.stringify(user));
  }

  clear(): void {
    this.safeRemove(this.tokenKey);
    this.safeRemove(this.userKey);
  }

  private safeGet(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private safeSet(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // no-op
    }
  }

  private safeRemove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // no-op
    }
  }
}

