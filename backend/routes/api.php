<?php

declare(strict_types=1);

use App\Controllers\AdminController;
use App\Controllers\AuthController;
use App\Controllers\NutritionController;
use App\Controllers\ProfileController;
use App\Controllers\TrackingController;
use App\Controllers\WorkoutController;
use App\Core\Router;
use App\Middleware\AdminMiddleware;
use App\Middleware\AuthMiddleware;

return static function (Router $router): void {
    $auth = [AuthMiddleware::class];
    $admin = [AuthMiddleware::class, AdminMiddleware::class];

    // Auth
    $router->post('/api/auth/register', [AuthController::class, 'register']);
    $router->post('/api/auth/login', [AuthController::class, 'login']);
    $router->post('/api/auth/forgot-password', [AuthController::class, 'forgotPassword']);

    // Profile
    $router->get('/api/profile', [ProfileController::class, 'show'], $auth);
    $router->put('/api/profile', [ProfileController::class, 'update'], $auth);

    // Workout
    $router->post('/api/workout/generate', [WorkoutController::class, 'generate'], $auth);
    $router->get('/api/workout/current', [WorkoutController::class, 'current'], $auth);
    $router->get('/api/workout/history', [WorkoutController::class, 'history'], $auth);
    $router->patch('/api/workout/session/{id}/complete', [WorkoutController::class, 'completeSession'], $auth);

    // Nutrition
    $router->post('/api/nutrition/generate', [NutritionController::class, 'generate'], $auth);
    $router->get('/api/nutrition/current', [NutritionController::class, 'current'], $auth);
    $router->get('/api/nutrition/tips', [NutritionController::class, 'tips'], $auth);

    // Tracking
    $router->post('/api/tracking/weight', [TrackingController::class, 'addWeight'], $auth);
    $router->get('/api/tracking/weight', [TrackingController::class, 'listWeight'], $auth);
    $router->get('/api/tracking/statistics', [TrackingController::class, 'statistics'], $auth);

    // Admin
    $router->get('/api/admin/users', [AdminController::class, 'listUsers'], $admin);
    $router->post('/api/admin/users', [AdminController::class, 'createUser'], $admin);
    $router->put('/api/admin/users/{id}', [AdminController::class, 'updateUser'], $admin);
    $router->delete('/api/admin/users/{id}', [AdminController::class, 'deleteUser'], $admin);

    $router->get('/api/admin/exercises', [AdminController::class, 'listExercises'], $admin);
    $router->post('/api/admin/exercises', [AdminController::class, 'createExercise'], $admin);
    $router->put('/api/admin/exercises/{id}', [AdminController::class, 'updateExercise'], $admin);
    $router->delete('/api/admin/exercises/{id}', [AdminController::class, 'deleteExercise'], $admin);

    $router->get('/api/admin/meals', [AdminController::class, 'listMeals'], $admin);
    $router->post('/api/admin/meals', [AdminController::class, 'createMeal'], $admin);
    $router->put('/api/admin/meals/{id}', [AdminController::class, 'updateMeal'], $admin);
    $router->delete('/api/admin/meals/{id}', [AdminController::class, 'deleteMeal'], $admin);

    $router->get('/api/admin/statistics', [AdminController::class, 'statistics'], $admin);
};

