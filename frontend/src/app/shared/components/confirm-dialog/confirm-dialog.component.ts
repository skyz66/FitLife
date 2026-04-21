import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div *ngIf="open" class="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" (click)="cancel.emit()"></div>
      <div class="relative bg-white dark:bg-surface-800 rounded-2xl shadow-xl p-6 max-w-sm w-full animate-slide">
        <div class="flex items-start gap-4 mb-4">
          <div class="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
            <i data-feather="alert-triangle" class="w-5 h-5 text-red-500"></i>
          </div>
          <div>
            <h3 class="font-display font-bold text-zinc-900 dark:text-white">{{ title }}</h3>
            <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{{ message }}</p>
          </div>
        </div>
        <div class="flex gap-3 justify-end">
          <button (click)="cancel.emit()" class="btn-secondary text-sm">Annuler</button>
          <button (click)="confirm.emit()" class="btn-danger text-sm">{{ confirmLabel }}</button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirmer';
  @Input() message = 'Êtes-vous sûr de vouloir effectuer cette action?';
  @Input() confirmLabel = 'Confirmer';
  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}
