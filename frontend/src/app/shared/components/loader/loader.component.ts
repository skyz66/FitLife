import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-loader',
  template: `
    <div [class]="fullscreen ? 'fixed inset-0 bg-white/80 dark:bg-surface-950/80 backdrop-blur-sm z-50 flex items-center justify-center' : 'flex items-center justify-center py-12'">
      <div class="flex flex-col items-center gap-3">
        <div class="w-10 h-10 border-3 border-surface-200 border-t-primary-500 rounded-full animate-spin"></div>
        <p *ngIf="label" class="text-sm text-zinc-500 dark:text-zinc-400">{{ label }}</p>
      </div>
    </div>
  `,
  styles: [`.border-3 { border-width: 3px; }`]
})
export class LoaderComponent {
  @Input() fullscreen = false;
  @Input() label = '';
}
