import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private darkMode = new BehaviorSubject<boolean>(false);
  darkMode$ = this.darkMode.asObservable();

  constructor() {
    const stored = localStorage.getItem('fitlife_dark');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = stored ? stored === 'true' : prefersDark;
    this.setDark(isDark);
  }

  get isDark(): boolean { return this.darkMode.value; }

  toggle(): void { this.setDark(!this.darkMode.value); }

  setDark(val: boolean): void {
    this.darkMode.next(val);
    localStorage.setItem('fitlife_dark', String(val));
    if (val) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }
}
