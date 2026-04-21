<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Helpers\Response;
use App\Helpers\Validator;
use App\Models\Exercise;
use App\Models\MealTemplate;
use App\Models\Statistics;
use App\Models\User;
use Throwable;

final class AdminController
{
    public function __construct(
        private readonly User $users = new User(),
        private readonly Exercise $exercises = new Exercise(),
        private readonly MealTemplate $mealTemplates = new MealTemplate(),
        private readonly Statistics $statistics = new Statistics()
    ) {
    }

    public function listUsers(Request $request): void
    {
        $page = (int) $request->query('page', 1);
        $perPage = (int) $request->query('per_page', 20);
        $result = $this->users->listUsers($page, $perPage);

        Response::success(
            $result['items'],
            'Users retrieved.',
            200,
            [
                'pagination' => [
                    'page' => $result['page'],
                    'per_page' => $result['per_page'],
                    'total' => $result['total'],
                ],
            ]
        );
    }

    public function createUser(Request $request): void
    {
        $input = Validator::only($request->all(), [
            'full_name',
            'email',
            'password',
            'role',
            'age',
            'sex',
            'height',
            'weight',
            'goal',
            'activity_level',
        ]);

        $errors = Validator::validate($input, [
            'full_name' => 'required|min:2|max:150',
            'email' => 'required|email|max:191',
            'password' => 'required|min:8|max:255',
            'role' => 'required|in:user,admin',
            'age' => 'integer|min:10|max:120',
            'sex' => 'in:male,female,other',
            'height' => 'numeric|min:50|max:300',
            'weight' => 'numeric|min:20|max:500',
            'goal' => 'max:120',
            'activity_level' => 'max:50',
        ]);

        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $existing = $this->users->findByEmail((string) $input['email']);
            if ($existing !== null) {
                Response::error('Email already exists.', 409);
            }

            $created = $this->users->create([
                ...$input,
                'password_hash' => password_hash((string) $input['password'], PASSWORD_DEFAULT),
            ]);
            Response::success($created, 'User created.', 201);
        } catch (Throwable $exception) {
            Response::error('Unable to create user.', 500);
        }
    }

    public function updateUser(Request $request): void
    {
        $id = (int) $request->routeParam('id', 0);
        if ($id <= 0) {
            Response::error('Invalid user id.', 422);
        }

        $input = Validator::only($request->all(), [
            'full_name',
            'email',
            'password',
            'role',
            'age',
            'sex',
            'height',
            'weight',
            'goal',
            'activity_level',
        ]);
        if ($input === []) {
            Response::error('No updatable fields were provided.', 422);
        }

        $errors = Validator::validate($input, [
            'full_name' => 'min:2|max:150',
            'email' => 'email|max:191',
            'password' => 'min:8|max:255',
            'role' => 'in:user,admin',
            'age' => 'integer|min:10|max:120',
            'sex' => 'in:male,female,other',
            'height' => 'numeric|min:50|max:300',
            'weight' => 'numeric|min:20|max:500',
            'goal' => 'max:120',
            'activity_level' => 'max:50',
        ]);
        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $updated = $this->users->adminUpdate($id, $input);
            if ($updated === null) {
                Response::error('User not found.', 404);
            }

            Response::success($updated, 'User updated.');
        } catch (Throwable $exception) {
            Response::error('Unable to update user.', 500);
        }
    }

    public function deleteUser(Request $request): void
    {
        $id = (int) $request->routeParam('id', 0);
        if ($id <= 0) {
            Response::error('Invalid user id.', 422);
        }

        $auth = $request->getAttribute('auth', []);
        if ($id === (int) ($auth['sub'] ?? 0)) {
            Response::error('Admin cannot delete own account.', 409);
        }

        try {
            $deleted = $this->users->deleteById($id);
            if (!$deleted) {
                Response::error('User not found.', 404);
            }

            Response::success(null, 'User deleted.');
        } catch (Throwable $exception) {
            Response::error('Unable to delete user.', 500);
        }
    }

    public function listExercises(Request $request): void
    {
        $page = (int) $request->query('page', 1);
        $perPage = (int) $request->query('per_page', 20);
        $result = $this->exercises->list($page, $perPage);

        Response::success(
            $result['items'],
            'Exercises retrieved.',
            200,
            [
                'pagination' => [
                    'page' => $result['page'],
                    'per_page' => $result['per_page'],
                    'total' => $result['total'],
                ],
            ]
        );
    }

    public function createExercise(Request $request): void
    {
        $input = Validator::only($request->all(), [
            'name',
            'muscle_group',
            'equipment',
            'difficulty',
            'instructions',
            'is_active',
        ]);
        $errors = Validator::validate($input, [
            'name' => 'required|min:2|max:120',
            'muscle_group' => 'max:80',
            'equipment' => 'max:80',
            'difficulty' => 'in:beginner,intermediate,advanced',
            'instructions' => 'max:2000',
        ]);

        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $created = $this->exercises->create($input);
            Response::success($created, 'Exercise created.', 201);
        } catch (Throwable $exception) {
            Response::error('Unable to create exercise.', 500);
        }
    }

    public function updateExercise(Request $request): void
    {
        $id = (int) $request->routeParam('id', 0);
        if ($id <= 0) {
            Response::error('Invalid exercise id.', 422);
        }

        $input = Validator::only($request->all(), [
            'name',
            'muscle_group',
            'equipment',
            'difficulty',
            'instructions',
            'is_active',
        ]);
        if ($input === []) {
            Response::error('No updatable fields were provided.', 422);
        }

        $errors = Validator::validate($input, [
            'name' => 'min:2|max:120',
            'muscle_group' => 'max:80',
            'equipment' => 'max:80',
            'difficulty' => 'in:beginner,intermediate,advanced',
            'instructions' => 'max:2000',
        ]);
        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $updated = $this->exercises->update($id, $input);
            if ($updated === null) {
                Response::error('Exercise not found.', 404);
            }

            Response::success($updated, 'Exercise updated.');
        } catch (Throwable $exception) {
            Response::error('Unable to update exercise.', 500);
        }
    }

    public function deleteExercise(Request $request): void
    {
        $id = (int) $request->routeParam('id', 0);
        if ($id <= 0) {
            Response::error('Invalid exercise id.', 422);
        }

        try {
            $deleted = $this->exercises->delete($id);
            if (!$deleted) {
                Response::error('Exercise not found.', 404);
            }

            Response::success(null, 'Exercise deleted.');
        } catch (Throwable $exception) {
            Response::error('Unable to delete exercise.', 500);
        }
    }

    public function listMeals(Request $request): void
    {
        $page = (int) $request->query('page', 1);
        $perPage = (int) $request->query('per_page', 20);
        $result = $this->mealTemplates->list($page, $perPage);

        Response::success(
            $result['items'],
            'Meal templates retrieved.',
            200,
            [
                'pagination' => [
                    'page' => $result['page'],
                    'per_page' => $result['per_page'],
                    'total' => $result['total'],
                ],
            ]
        );
    }

    public function createMeal(Request $request): void
    {
        $input = Validator::only($request->all(), [
            'name',
            'meal_type',
            'calories',
            'protein_grams',
            'carbs_grams',
            'fat_grams',
            'ingredients',
            'is_active',
        ]);
        $errors = Validator::validate($input, [
            'name' => 'required|min:2|max:120',
            'meal_type' => 'required|in:breakfast,lunch,dinner,snack',
            'calories' => 'numeric|min:0|max:5000',
            'protein_grams' => 'numeric|min:0|max:500',
            'carbs_grams' => 'numeric|min:0|max:1000',
            'fat_grams' => 'numeric|min:0|max:500',
            'ingredients' => 'max:5000',
        ]);
        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $created = $this->mealTemplates->create($input);
            Response::success($created, 'Meal template created.', 201);
        } catch (Throwable $exception) {
            Response::error('Unable to create meal template.', 500);
        }
    }

    public function updateMeal(Request $request): void
    {
        $id = (int) $request->routeParam('id', 0);
        if ($id <= 0) {
            Response::error('Invalid meal template id.', 422);
        }

        $input = Validator::only($request->all(), [
            'name',
            'meal_type',
            'calories',
            'protein_grams',
            'carbs_grams',
            'fat_grams',
            'ingredients',
            'is_active',
        ]);
        if ($input === []) {
            Response::error('No updatable fields were provided.', 422);
        }

        $errors = Validator::validate($input, [
            'name' => 'min:2|max:120',
            'meal_type' => 'in:breakfast,lunch,dinner,snack',
            'calories' => 'numeric|min:0|max:5000',
            'protein_grams' => 'numeric|min:0|max:500',
            'carbs_grams' => 'numeric|min:0|max:1000',
            'fat_grams' => 'numeric|min:0|max:500',
            'ingredients' => 'max:5000',
        ]);
        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $updated = $this->mealTemplates->update($id, $input);
            if ($updated === null) {
                Response::error('Meal template not found.', 404);
            }

            Response::success($updated, 'Meal template updated.');
        } catch (Throwable $exception) {
            Response::error('Unable to update meal template.', 500);
        }
    }

    public function deleteMeal(Request $request): void
    {
        $id = (int) $request->routeParam('id', 0);
        if ($id <= 0) {
            Response::error('Invalid meal template id.', 422);
        }

        try {
            $deleted = $this->mealTemplates->delete($id);
            if (!$deleted) {
                Response::error('Meal template not found.', 404);
            }

            Response::success(null, 'Meal template deleted.');
        } catch (Throwable $exception) {
            Response::error('Unable to delete meal template.', 500);
        }
    }

    public function statistics(Request $request): void
    {
        try {
            $stats = $this->statistics->adminOverview();
            Response::success($stats, 'Admin statistics retrieved.');
        } catch (Throwable $exception) {
            Response::error('Unable to fetch admin statistics.', 500);
        }
    }
}

