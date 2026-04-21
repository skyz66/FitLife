import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div class="w-20 h-20 rounded-2xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center mb-4">
        <i [attr.data-feather]="icon" class="w-8 h-8 text-zinc-400 dark:text-zinc-500"></i>
      </div>
      <h3 class="font-display text-lg font-semibold text-zinc-700 dark:text-zinc-300 mb-2">{{ title }}</h3>
      <p class="text-sm text-zinc-400 dark:text-zinc-500 max-w-sm mb-6">{{ description }}</p>
      <button *ngIf="actionLabel" (click)="action.emit()" class="btn-primary">{{ actionLabel }}</button>
    </div>
  `,
})
export class EmptyStateComponent {
  @Input() icon = 'inbox';
  @Input() title = 'Aucun résultat';
  @Input() description = '';
  @Input() actionLabel = '';
  @Output() action = new EventEmitter<void>();
}
