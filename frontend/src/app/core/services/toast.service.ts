import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Notification } from '../models';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private toastsSubject = new BehaviorSubject<Notification[]>([]);
  toasts$ = this.toastsSubject.asObservable();

  private show(type: Notification['type'], message: string, duration = 3500): void {
    const id = Date.now().toString();
    const toasts = [...this.toastsSubject.value, { id, type, message, duration }];
    this.toastsSubject.next(toasts);
    setTimeout(() => this.remove(id), duration);
  }

  success(msg: string) { this.show('success', msg); }
  error(msg: string) { this.show('error', msg, 5000); }
  info(msg: string) { this.show('info', msg); }
  warning(msg: string) { this.show('warning', msg); }

  remove(id: string): void {
    this.toastsSubject.next(this.toastsSubject.value.filter(t => t.id !== id));
  }
}
