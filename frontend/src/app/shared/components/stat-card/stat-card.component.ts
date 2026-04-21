import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  template: `
    <div class="stat-card animate-slide">
      <div class="flex items-start justify-between">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-1">{{ label }}</p>
          <p class="text-3xl font-display font-bold text-zinc-900 dark:text-white">{{ value }}</p>
          <p *ngIf="sub" class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{{ sub }}</p>
        </div>
        <div [ngStyle]="{'background': iconBg}"
          class="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0">
          <i [attr.data-feather]="icon" class="w-5 h-5" [ngStyle]="{'color': iconColor}"></i>
        </div>
      </div>
      <div *ngIf="trend !== undefined" class="mt-4 flex items-center gap-1.5">
        <span [class.text-green-500]="trend >= 0" [class.text-red-500]="trend < 0"
              class="flex items-center gap-0.5 text-sm font-semibold">
          <i [attr.data-feather]="trend >= 0 ? 'trending-up' : 'trending-down'" class="w-3.5 h-3.5"></i>
          {{ trend >= 0 ? '+' : '' }}{{ trend }}%
        </span>
        <span class="text-xs text-zinc-400">vs semaine dernière</span>
      </div>
      <div *ngIf="progress !== undefined" class="mt-4">
        <div class="progress-bar">
          <div class="progress-fill" [style.width.%]="progress"></div>
        </div>
        <p class="text-xs text-zinc-400 mt-1">{{ progress }}% de l'objectif</p>
      </div>
    </div>
  `,
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: string | number = '';
  @Input() sub = '';
  @Input() icon = 'activity';
  @Input() iconBg = '#f0fdf4';
  @Input() iconColor = '#16a34a';
  @Input() trend?: number;
  @Input() progress?: number;
}
