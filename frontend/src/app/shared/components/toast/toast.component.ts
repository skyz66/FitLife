import { Component, OnInit } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { Notification } from '../../../core/models';

@Component({
  selector: 'app-toast',
  templateUrl: './toast.component.html',
})
export class ToastComponent implements OnInit {
  toasts: Notification[] = [];

  constructor(private toastService: ToastService) {}

  ngOnInit(): void {
    this.toastService.toasts$.subscribe(t => this.toasts = t);
  }

  dismiss(id: string): void { this.toastService.remove(id); }

  iconFor(type: string): string {
    const icons: any = { success: 'check-circle', error: 'x-circle', warning: 'alert-triangle', info: 'info' };
    return icons[type] || 'info';
  }

  colorFor(type: string): string {
    const colors: any = {
      success: 'bg-green-50 border-green-200 text-green-800',
      error: 'bg-red-50 border-red-200 text-red-800',
      warning: 'bg-amber-50 border-amber-200 text-amber-800',
      info: 'bg-blue-50 border-blue-200 text-blue-800',
    };
    return colors[type] || colors['info'];
  }

  iconColorFor(type: string): string {
    const c: any = { success: 'text-green-500', error: 'text-red-500', warning: 'text-amber-500', info: 'text-blue-500' };
    return c[type] || c['info'];
  }
}
