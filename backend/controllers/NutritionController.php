<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Helpers\Response;
use App\Helpers\Validator;
use App\Models\NutritionPlan;
use App\Models\User;
use App\Services\AiService;
use App\Services\AiServiceException;
use Throwable;

final class NutritionController
{
    public function __construct(
        private readonly NutritionPlan $nutritionPlans = new NutritionPlan(),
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
            'meals_per_day',
            'activity_level',
            'age',
            'sex',
            'height',
            'weight',
        ]);

        $allergiesInput = $request->input('allergies', []);
        if (is_string($allergiesInput)) {
            $allergiesInput = preg_split('/[,\n]/', $allergiesInput) ?: [];
        }

        if (!is_array($allergiesInput)) {
            Response::error('Validation failed.', 422, ['allergies' => ['Must be an array or comma-separated string.']]);
        }

        $options['allergies'] = array_slice(
            array_values(
                array_filter(
                    array_map(static fn (mixed $item): string => mb_substr(trim((string) $item), 0, 80), $allergiesInput),
                    static fn (string $item): bool => $item !== ''
                )
            ),
            0,
            20
        );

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
            'meals_per_day' => 'integer|min:2|max:6',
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
            $generatedPlan = $this->aiService->generateNutritionPlan($user, $options);
            $savedPlan = $this->nutritionPlans->createGeneratedPlan($userId, $generatedPlan);
            Response::success($savedPlan, 'Nutrition plan generated successfully.', 201);
        } catch (AiServiceException $exception) {
            Response::error($exception->getMessage(), $exception->statusCode());
        } catch (Throwable $exception) {
            Response::error('Unable to generate nutrition plan.', 500);
        }
    }

    public function current(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);

        $plan = $this->nutritionPlans->getCurrentByUser($userId);
        if ($plan === null) {
            Response::error('No active nutrition plan found.', 404);
        }

        Response::success($plan, 'Current nutrition plan retrieved.');
    }

    public function tips(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);
        $user = $this->users->findPublicById($userId);

        if ($user === null) {
            Response::error('User not found.', 404);
        }

        $tips = $this->tipsForGoal((string) ($user['goal'] ?? 'maintain'));
        Response::success($tips, 'Nutrition tips retrieved.', 200, ['count' => count($tips)]);
    }

    private function tipsForGoal(string $goal): array
    {
        $tips = [
            'Prioritize protein in every main meal to support recovery and satiety.',
            'Use mostly whole foods and keep ultra-processed meals occasional.',
            'Plan hydration ahead of training and track water intake daily.',
            'Keep meal timing consistent to improve adherence.',
        ];

        if ($goal === 'lose_weight') {
            $tips[] = 'Use high-volume vegetables and lean protein to manage hunger in deficit phases.';
        }

        if ($goal === 'gain_muscle') {
            $tips[] = 'Include a carbohydrate source before training to improve session intensity.';
        }

        return $tips;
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
