<?php

declare(strict_types=1);

namespace App\Services;

final class WorkoutGeneratorService
{
    public function __construct(
        private readonly AiService $aiService = new AiService()
    ) {
    }

    public function generatePlan(array $user, array $options = []): array
    {
        return $this->aiService->generateWorkoutPlan($user, $options);
    }
}
