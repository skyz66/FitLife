import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { AuthLayoutComponent } from './shared/layouts/auth-layout/auth-layout.component';
import { UserLayoutComponent } from './shared/layouts/user-layout/user-layout.component';

import { SidebarComponent } from './shared/components/sidebar/sidebar.component';
import { ToastComponent } from './shared/components/toast/toast.component';
import { StatCardComponent } from './shared/components/stat-card/stat-card.component';
import { LoaderComponent } from './shared/components/loader/loader.component';
import { EmptyStateComponent } from './shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';

import { TitleCasePipe, MinWeightPipe, MaxWeightPipe, MealCountPipe } from './shared/pipes/shared.pipes';

import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { ForgotPasswordComponent } from './features/auth/forgot-password/forgot-password.component';

import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ProfileComponent } from './features/profile/profile.component';

import { WorkoutProgramGenerateComponent } from './features/sport-program/generate/workout-program-generate.component';
import { WorkoutProgramViewComponent } from './features/sport-program/view/workout-program-view.component';
import { WorkoutProgramHistoryComponent } from './features/sport-program/history/workout-program-history.component';

import { NutritionPlanGenerateComponent } from './features/nutrition/generate/nutrition-plan-generate.component';
import { NutritionPlanViewComponent } from './features/nutrition/view/nutrition-plan-view.component';
import { NutritionTipsPageComponent } from './features/nutrition/tips/nutrition-tips.component';

import { WeightComponent } from './features/tracking/weight/weight.component';
import { StatisticsComponent } from './features/tracking/statistics/statistics.component';

import { AdminDashboardComponent } from './features/admin/dashboard/admin-dashboard.component';
import { AdminUsersComponent } from './features/admin/users/users.component';
import { AdminExercisesComponent } from './features/admin/exercises/exercises.component';
import { AdminMealsComponent } from './features/admin/meals/meals.component';
import { AdminStatisticsComponent } from './features/admin/statistics/admin-statistics.component';
import { AuthTokenInterceptor } from './core/interceptors/auth-token.interceptor';

@NgModule({
  declarations: [
    AppComponent,
    AuthLayoutComponent, UserLayoutComponent,
    SidebarComponent, ToastComponent, StatCardComponent,
    LoaderComponent, EmptyStateComponent, ConfirmDialogComponent,
    TitleCasePipe, MinWeightPipe, MaxWeightPipe, MealCountPipe,
    LoginComponent, RegisterComponent, ForgotPasswordComponent,
    DashboardComponent, ProfileComponent,
    WorkoutProgramGenerateComponent, WorkoutProgramViewComponent, WorkoutProgramHistoryComponent,
    NutritionPlanGenerateComponent, NutritionPlanViewComponent, NutritionTipsPageComponent,
    WeightComponent, StatisticsComponent,
    AdminDashboardComponent, AdminUsersComponent, AdminExercisesComponent,
    AdminMealsComponent, AdminStatisticsComponent,
  ],
  imports: [
    BrowserModule, CommonModule, FormsModule,
    ReactiveFormsModule, HttpClientModule, AppRoutingModule,
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthTokenInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
