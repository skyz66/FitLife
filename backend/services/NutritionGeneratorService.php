<?php

declare(strict_types=1);

namespace App\Services;

final class NutritionGeneratorService
{
    public function __construct(
        private readonly AiService $aiService = new AiService()
    ) {
    }

    public function generatePlan(array $user, array $options = []): array
    {
        return $this->aiService->generateNutritionPlan($user, $options);
    }

    public function getTips(?string $goal = null): array
    {
        $tips = [
            'Keep protein intake consistent across meals.',
            'Prefer whole foods over heavily processed options.',
            'Plan meals one day ahead to reduce missed targets.',
            'Track hydration daily and adjust around training sessions.',
        ];

        if ($goal === 'fat_loss') {
            $tips[] = 'Use volume-rich vegetables to manage hunger during calorie deficit.';
        }

        if ($goal === 'muscle_gain') {
            $tips[] = 'Add a pre-workout carb source for better training intensity.';
        }

        return $tips;
    }

}
