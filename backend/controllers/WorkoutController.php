<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Helpers\Response;
use App\Helpers\Validator;
use App\Models\User;
use App\Models\WorkoutPlan;
use App\Services\AiService;
use App\Services\AiServiceException;
use Throwable;

final class WorkoutController
{
    public function __construct(
        private readonly WorkoutPlan $workoutPlans = new WorkoutPlan(),
        private readonly User $users = new User(),
        private readonly AiService $aiService = new AiService()
    ) {
    }

    public function generate(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);
        $user = $this->users->findPublicById($userId);

        if ($user === null) {
            Response::error('User not found.', 404);
        }

        $options = Validator::only($request->all(), [
            'goal',
            'duration_weeks',
            'days_per_week',
            'training_level',
            'session_duration',
            'injuries_or_limitations',
            'activity_level',
            'age',
            'sex',
            'height',
            'weight',
        ]);

        $takesCreatine = $this->normalizeBoolean(
            $request->input('takes_creatine', $request->input('takesCreatine', false))
        );
        if ($takesCreatine === null) {
            Response::error('Validation failed.', 422, ['takes_creatine' => ['Must be a boolean.']]);
        }
        $options['takes_creatine'] = $takesCreatine;

        $errors = Validator::validate($options, [
            'goal' => 'max:120|in:lose_weight,maintain,gain_muscle,fat_loss,muscle_gain',
            'duration_weeks' => 'integer|min:4|max:12',
            'days_per_week' => 'integer|min:1|max:7',
            'training_level' => 'max:40|in:beginner,intermediate,advanced',
            'session_duration' => 'integer|min:20|max:180',
            'injuries_or_limitations' => 'max:500',
            'activity_level' => 'max:40|in:low,moderate,high',
            'age' => 'integer|min:13|max:90',
            'sex' => 'in:male,female,other',
            'height' => 'numeric|min:120|max:230',
            'weight' => 'numeric|min:35|max:250',
        ]);
        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $generatedPlan = $this->aiService->generateWorkoutPlan($user, $options);
            $savedPlan = $this->workoutPlans->createGeneratedPlan($userId, $generatedPlan);

            Response::success($savedPlan, 'Workout plan generated successfully.', 201);
        } catch (AiServiceException $exception) {
            Response::error($exception->getMessage(), $exception->statusCode());
        } catch (Throwable $exception) {
            Response::error('Unable to generate workout plan.', 500);
        }
    }

    public function current(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);

        $plan = $this->workoutPlans->getCurrentByUser($userId);
        if ($plan === null) {
            Response::error('No active workout plan found.', 404);
        }

        Response::success($plan, 'Current workout plan retrieved.');
    }

    public function history(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);

        $history = $this->workoutPlans->getHistoryByUser($userId);
        Response::success($history, 'Workout history retrieved.', 200, ['count' => count($history)]);
    }

    public function completeSession(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);
        $sessionId = (int) $request->routeParam('id', 0);

        if ($sessionId <= 0) {
            Response::error('Invalid session id.', 422);
        }

        try {
            $updated = $this->workoutPlans->markSessionCompleted($sessionId, $userId);
            if (!$updated) {
                Response::error('Workout session not found.', 404);
            }

            Response::success(
                ['session_id' => $sessionId, 'is_completed' => true],
                'Workout session marked as complete.'
            );
        } catch (Throwable $exception) {
            Response::error('Unable to complete workout session.', 500);
        }
    }

    private function normalizeBoolean(mixed $value): ?bool
    {
        if (is_bool($value)) {
            return $value;
        }

        if (is_int($value)) {
            return match ($value) {
                0 => false,
                1 => true,
                default => null,
            };
        }

        if (is_string($value)) {
            $normalized = strtolower(trim($value));
            return match ($normalized) {
                'true', '1', 'yes', 'on' => true,
                'false', '0', 'no', 'off' => false,
                default => null,
            };
        }

        return null;
    }
}
