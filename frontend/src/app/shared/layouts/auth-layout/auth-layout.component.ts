import { Component, AfterViewInit } from '@angular/core';
import * as feather from 'feather-icons';

@Component({
  selector: 'app-auth-layout',
  template: `
    <div class="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-100 dark:from-surface-950 dark:via-surface-900 dark:to-surface-950 flex">
      <!-- Left branding panel (hidden on mobile) -->
      <div class="hidden lg:flex lg:w-2/5 xl:w-1/2 bg-gradient-to-br from-primary-600 to-primary-800 flex-col justify-between p-12 relative overflow-hidden">
        <!-- Decorative circles -->
        <div class="absolute -top-24 -left-24 w-96 h-96 bg-white/5 rounded-full"></div>
        <div class="absolute -bottom-32 -right-32 w-[500px] h-[500px] bg-white/5 rounded-full"></div>
        <div class="absolute top-1/3 right-8 w-32 h-32 bg-white/10 rounded-2xl rotate-12"></div>

        <div class="relative z-10">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round">
                <path d="M18 20V10M12 20V4M6 20v-6"/>
              </svg>
            </div>
            <span class="font-display text-2xl font-bold text-white">FitLife</span>
          </div>
        </div>

        <div class="relative z-10">
          <h2 class="font-display text-4xl font-bold text-white leading-tight mb-4">
            Transformez votre corps,<br>changez votre vie.
          </h2>
          <p class="text-primary-200 text-lg leading-relaxed mb-8">
            Programmes sportifs personnalisés, plans nutritionnels adaptés et suivi de votre progression — tout en un.
          </p>
          <div class="grid grid-cols-2 gap-4">
            <div class="bg-white/10 backdrop-blur rounded-xl p-4">
              <p class="text-2xl font-display font-bold text-white">+2400</p>
              <p class="text-primary-200 text-sm mt-1">Membres actifs</p>
            </div>
            <div class="bg-white/10 backdrop-blur rounded-xl p-4">
              <p class="text-2xl font-display font-bold text-white">98%</p>
              <p class="text-primary-200 text-sm mt-1">Satisfaction</p>
            </div>
            <div class="bg-white/10 backdrop-blur rounded-xl p-4">
              <p class="text-2xl font-display font-bold text-white">500+</p>
              <p class="text-primary-200 text-sm mt-1">Exercices</p>
            </div>
            <div class="bg-white/10 backdrop-blur rounded-xl p-4">
              <p class="text-2xl font-display font-bold text-white">100%</p>
              <p class="text-primary-200 text-sm mt-1">Personnalisé</p>
            </div>
          </div>
        </div>

        <p class="relative z-10 text-primary-300 text-sm">© 2024 FitLife. Tous droits réservés.</p>
      </div>

      <!-- Right form panel -->
      <div class="flex-1 flex items-center justify-center p-6 lg:p-12 overflow-y-auto">
        <div class="w-full max-w-md">
          <!-- Mobile logo -->
          <div class="flex items-center gap-2 mb-8 lg:hidden">
            <div class="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round">
                <path d="M18 20V10M12 20V4M6 20v-6"/>
              </svg>
            </div>
            <span class="font-display text-xl font-bold text-zinc-900 dark:text-white">FitLife</span>
          </div>
          <router-outlet></router-outlet>
        </div>
      </div>
    </div>
    <app-toast></app-toast>
  `,
})
export class AuthLayoutComponent implements AfterViewInit {
  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }
}
