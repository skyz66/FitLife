import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

import { AuthLayoutComponent } from './shared/layouts/auth-layout/auth-layout.component';
import { UserLayoutComponent } from './shared/layouts/user-layout/user-layout.component';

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

const routes: Routes = [
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      { path: 'login', component: LoginComponent },
      { path: 'register', component: RegisterComponent },
      { path: 'forgot-password', component: ForgotPasswordComponent },
    ]
  },
  {
    path: '',
    component: UserLayoutComponent,
    canActivate: [AuthGuard],
    data: { role: 'user' },
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'profile', component: ProfileComponent },
      { path: 'sport-program/generate', component: WorkoutProgramGenerateComponent },
      { path: 'sport-program/view', component: WorkoutProgramViewComponent },
      { path: 'sport-program/history', component: WorkoutProgramHistoryComponent },
      { path: 'nutrition/generate', component: NutritionPlanGenerateComponent },
      { path: 'nutrition/view', component: NutritionPlanViewComponent },
      { path: 'nutrition/tips', component: NutritionTipsPageComponent },
      { path: 'tracking/weight', component: WeightComponent },
      { path: 'tracking/statistics', component: StatisticsComponent },
    ]
  },
  {
    path: '',
    component: UserLayoutComponent,
    canActivate: [AuthGuard],
    data: { role: 'admin' },
    children: [
      { path: 'admin', component: AdminDashboardComponent },
      { path: 'admin/users', component: AdminUsersComponent },
      { path: 'admin/exercises', component: AdminExercisesComponent },
      { path: 'admin/meals', component: AdminMealsComponent },
      { path: 'admin/statistics', component: AdminStatisticsComponent },
    ]
  },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
