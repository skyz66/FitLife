<?php

declare(strict_types=1);

namespace App\Services;

use DateTimeImmutable;
use JsonException;

final class AiService
{
    private const OPENAI_RESPONSES_ENDPOINT = 'https://api.openai.com/v1/responses';
    private const HYDRATION_CREATINE = 'Increase water intake to at least 3-4 liters per day.';
    private const HYDRATION_STANDARD = 'Maintain normal hydration at around 2-3 liters of water per day.';

    private string $apiKey;
    private string $model;
    private int $timeoutSeconds;
    private bool $sslVerify;
    private ?string $caBundlePath;

    public function __construct()
    {
        $config = require dirname(__DIR__) . '/config/app.php';
        $this->apiKey = (string) ($config['openai_api_key'] ?? '');
        $this->model = (string) ($config['openai_model'] ?? 'gpt-4.1');
        $this->timeoutSeconds = max(10, (int) ($config['openai_timeout_seconds'] ?? 45));
        $this->sslVerify = (bool) ($config['openai_ssl_verify'] ?? true);
        $configuredCaBundlePath = trim((string) ($config['openai_ca_bundle_path'] ?? ''));
        $this->caBundlePath = $this->resolveCaBundlePath($configuredCaBundlePath);
    }

    public function generateWorkoutPlan(array $user, array $payload): array
    {
        $takesCreatine = $this->toBoolean($payload['takes_creatine'] ?? $payload['takesCreatine'] ?? false);
        $request = $this->buildWorkoutInput($user, $payload, $takesCreatine);

        $aiResponse = $this->requestStructuredJson(
            schemaName: 'fitlife_workout_plan_v2',
            systemPrompt: $this->buildWorkoutPrompt($takesCreatine),
            userPayload: $request,
            schema: $this->workoutSchema()
        );

        return $this->normalizeWorkoutPlan($aiResponse, $request, $takesCreatine);
    }

    public function generateNutritionPlan(array $user, array $payload): array
    {
        $takesCreatine = $this->toBoolean($payload['takes_creatine'] ?? $payload['takesCreatine'] ?? false);
        $request = $this->buildNutritionInput($user, $payload, $takesCreatine);

        $aiResponse = $this->requestStructuredJson(
            schemaName: 'fitlife_diet_plan_v2',
            systemPrompt: $this->buildNutritionPrompt($takesCreatine),
            userPayload: $request,
            schema: $this->nutritionSchema()
        );

        return $this->normalizeNutritionPlan($aiResponse, $request, $takesCreatine);
    }

    private function requestStructuredJson(
        string $schemaName,
        string $systemPrompt,
        array $userPayload,
        array $schema
    ): array {
        if ($this->apiKey === '') {
            throw new AiServiceException('AI generation is unavailable: OPENAI_API_KEY is missing in backend/.env.', 503);
        }

        $body = [
            'model' => $this->model,
            'input' => [
                [
                    'role' => 'system',
                    'content' => [
                        [
                            'type' => 'input_text',
                            'text' => $systemPrompt,
                        ],
                    ],
                ],
                [
                    'role' => 'user',
                    'content' => [
                        [
                            'type' => 'input_text',
                            'text' => $this->jsonEncode($userPayload),
                        ],
                    ],
                ],
            ],
            'temperature' => 0.35,
            'text' => [
                'format' => [
                    'type' => 'json_schema',
                    'name' => $schemaName,
                    'schema' => $schema,
                    'strict' => true,
                ],
            ],
        ];

        $ch = curl_init(self::OPENAI_RESPONSES_ENDPOINT);
        if ($ch === false) {
            throw new AiServiceException('Unable to initialize OpenAI request.', 500);
        }

        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $this->timeoutSeconds,
            CURLOPT_SSL_VERIFYPEER => $this->sslVerify,
            CURLOPT_SSL_VERIFYHOST => $this->sslVerify ? 2 : 0,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'Authorization: Bearer ' . $this->apiKey,
            ],
            CURLOPT_POSTFIELDS => $this->jsonEncode($body),
        ]);

        if ($this->sslVerify && $this->caBundlePath !== null) {
            curl_setopt($ch, CURLOPT_CAINFO, $this->caBundlePath);
        }

        $rawResponse = curl_exec($ch);
        $curlError = curl_error($ch);
        $httpStatus = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);

        if ($rawResponse === false) {
            throw new AiServiceException(
                $curlError !== '' ? 'OpenAI request failed: ' . $curlError : 'OpenAI request failed.',
                502
            );
        }

        $decoded = json_decode($rawResponse, true);
        if (!is_array($decoded)) {
            throw new AiServiceException('Invalid response from OpenAI service.', 502);
        }

        if ($httpStatus >= 400) {
            $upstreamMessage = (string) ($decoded['error']['message'] ?? 'OpenAI request failed.');
            $normalized = strtolower($upstreamMessage);

            if (str_contains($normalized, 'quota') || str_contains($normalized, 'billing')) {
                throw new AiServiceException(
                    'AI generation quota exceeded for the configured OpenAI account. Add credits or switch to an API key with available quota.',
                    503
                );
            }

            $statusCode = $httpStatus === 429 ? 503 : 502;
            throw new AiServiceException($upstreamMessage, $statusCode);
        }

        $jsonText = $this->extractTextFromResponse($decoded);
        if ($jsonText === null || trim($jsonText) === '') {
            throw new AiServiceException('OpenAI returned an empty response.', 502);
        }

        $structured = json_decode($jsonText, true);
        if (!is_array($structured)) {
            throw new AiServiceException('OpenAI returned invalid JSON content.', 502);
        }

        return $structured;
    }

    private function extractTextFromResponse(array $response): ?string
    {
        if (isset($response['output_text']) && is_string($response['output_text'])) {
            return $response['output_text'];
        }

        $parts = [];
        $output = $response['output'] ?? null;
        if (is_array($output)) {
            foreach ($output as $item) {
                if (!is_array($item) || !isset($item['content']) || !is_array($item['content'])) {
                    continue;
                }

                foreach ($item['content'] as $contentPart) {
                    if (!is_array($contentPart)) {
                        continue;
                    }

                    $text = $contentPart['text'] ?? null;
                    if (is_string($text) && $text !== '') {
                        $parts[] = $text;
                    }
                }
            }
        }

        return $parts === [] ? null : implode("\n", $parts);
    }

    private function buildWorkoutInput(array $user, array $payload, bool $takesCreatine): array
    {
        return [
            'goal' => $this->normalizeGoal((string) ($payload['goal'] ?? $user['goal'] ?? 'maintain')),
            'age' => $this->boundedInt($payload['age'] ?? $user['age'] ?? 25, 13, 90, 25),
            'sex' => $this->sanitizeString((string) ($payload['sex'] ?? $user['sex'] ?? 'other'), 20),
            'height' => $this->boundedInt($payload['height'] ?? $user['height'] ?? 170, 120, 230, 170),
            'weight' => $this->boundedInt($payload['weight'] ?? $user['weight'] ?? 70, 35, 250, 70),
            'activity_level' => $this->sanitizeString((string) ($payload['activity_level'] ?? $user['activity_level'] ?? 'moderate'), 40),
            'training_level' => $this->sanitizeString((string) ($payload['training_level'] ?? 'beginner'), 40),
            'duration_weeks' => $this->boundedInt($payload['duration_weeks'] ?? 4, 4, 12, 4),
            'days_per_week' => $this->boundedInt($payload['days_per_week'] ?? 4, 1, 7, 4),
            'session_duration' => $this->boundedInt($payload['session_duration'] ?? 45, 20, 180, 45),
            'injuries_or_limitations' => $this->sanitizeString((string) ($payload['injuries_or_limitations'] ?? ''), 500),
            'takes_creatine' => $takesCreatine,
        ];
    }

    private function buildNutritionInput(array $user, array $payload, bool $takesCreatine): array
    {
        $allergies = $payload['allergies'] ?? [];
        if (!is_array($allergies)) {
            $allergies = [];
        }

        return [
            'goal' => $this->normalizeGoal((string) ($payload['goal'] ?? $user['goal'] ?? 'maintain')),
            'age' => $this->boundedInt($payload['age'] ?? $user['age'] ?? 25, 13, 90, 25),
            'sex' => $this->sanitizeString((string) ($payload['sex'] ?? $user['sex'] ?? 'other'), 20),
            'height' => $this->boundedInt($payload['height'] ?? $user['height'] ?? 170, 120, 230, 170),
            'weight' => $this->boundedInt($payload['weight'] ?? $user['weight'] ?? 70, 35, 250, 70),
            'activity_level' => $this->sanitizeString((string) ($payload['activity_level'] ?? $user['activity_level'] ?? 'moderate'), 40),
            'duration_weeks' => $this->boundedInt($payload['duration_weeks'] ?? 4, 4, 12, 4),
            'meals_per_day' => $this->boundedInt($payload['meals_per_day'] ?? 4, 2, 6, 4),
            'allergies' => array_slice(
                array_values(
                    array_filter(
                        array_map(fn (mixed $entry): string => $this->sanitizeString((string) $entry, 80), $allergies),
                        static fn (string $entry): bool => $entry !== ''
                    )
                ),
                0,
                20
            ),
            'takes_creatine' => $takesCreatine,
        ];
    }

    private function normalizeWorkoutPlan(array $aiPlan, array $request, bool $takesCreatine): array
    {
        $root = is_array($aiPlan['workoutPlan'] ?? null) ? $aiPlan['workoutPlan'] : $aiPlan;

        $durationWeeks = $this->boundedInt(
            $root['durationWeeks'] ?? $root['duration_weeks'] ?? $request['duration_weeks'],
            4,
            12,
            4
        );
        $daysPerWeek = $this->boundedInt($request['days_per_week'] ?? 4, 1, 7, 4);
        $rawWeeks = is_array($root['weeks'] ?? null) ? $root['weeks'] : [];

        $flatSessions = [];
        $baseDate = new DateTimeImmutable('today');
        $previousWeekSignature = '';

        for ($weekNumber = 1; $weekNumber <= $durationWeeks; $weekNumber++) {
            $rawWeek = $this->resolveWeekPayload($rawWeeks, $weekNumber);
            $weekSessions = $this->normalizeWorkoutWeekSessions($rawWeek['sessions'] ?? null, $daysPerWeek, $weekNumber);
            $weekSessions = $this->applyWorkoutProgression($weekSessions, $weekNumber);

            $weekSignature = $this->workoutWeekSignature($weekSessions);
            if ($weekNumber > 1 && $weekSignature === $previousWeekSignature) {
                $weekSessions = $this->forceWorkoutVariation($weekSessions, $weekNumber);
                $weekSignature = $this->workoutWeekSignature($weekSessions);
            }
            $previousWeekSignature = $weekSignature;

            foreach ($weekSessions as $dayIndex => $session) {
                $sessionDate = $baseDate->modify('+' . ((($weekNumber - 1) * 7) + $dayIndex) . ' day');
                $flatSessions[] = [
                    'session_date' => $sessionDate->format('Y-m-d'),
                    'focus' => $this->sanitizeString((string) ($session['focus'] ?? 'Strength and Conditioning'), 120),
                    'notes' => $this->mergeNotes([
                        (string) ($session['notes'] ?? ''),
                        $this->workoutProgressionNote($weekNumber),
                        $takesCreatine ? self::HYDRATION_CREATINE : self::HYDRATION_STANDARD,
                    ], 800),
                    'exercises' => $this->normalizeWorkoutExercises($session['exercises'] ?? null),
                ];
            }
        }

        return [
            'title' => $this->sanitizeString(
                (string) ($root['programTitle'] ?? $root['title'] ?? 'Progressive Coaching Workout Program'),
                150
            ),
            'goal' => $this->normalizeGoal((string) ($root['goal'] ?? $request['goal'] ?? 'maintain')),
            'duration_weeks' => $durationWeeks,
            'generated_by' => 'openai-' . $this->model,
            'sessions' => $flatSessions,
        ];
    }

    private function normalizeWorkoutWeekSessions(mixed $value, int $daysPerWeek, int $weekNumber): array
    {
        $rawSessions = is_array($value) ? array_values($value) : [];
        $sessions = [];

        for ($dayIndex = 0; $dayIndex < $daysPerWeek; $dayIndex++) {
            $raw = is_array($rawSessions[$dayIndex] ?? null) ? $rawSessions[$dayIndex] : [];

            $focus = $this->sanitizeString(
                (string) ($raw['focus'] ?? $raw['sessionTitle'] ?? $this->fallbackWorkoutFocus($dayIndex)),
                120
            );
            $notes = $this->sanitizeString(
                (string) ($raw['notes'] ?? 'Train with strict form and controlled effort.'),
                600
            );

            $exercises = $this->normalizeWorkoutExercises($raw['exercises'] ?? null);
            if (count($exercises) < 3) {
                $exercises = $this->fallbackWorkoutExercises($focus, $weekNumber);
            }

            $sessions[] = [
                'focus' => $focus,
                'notes' => $notes,
                'exercises' => $exercises,
            ];
        }

        return $sessions;
    }

    private function applyWorkoutProgression(array $sessions, int $weekNumber): array
    {
        $repBump = match (true) {
            $weekNumber >= 4 => 3,
            $weekNumber === 3 => 2,
            $weekNumber === 2 => 1,
            default => 0,
        };

        $setBump = match (true) {
            $weekNumber >= 4 => 1,
            $weekNumber === 3 => 1,
            default => 0,
        };

        $restReduction = match (true) {
            $weekNumber >= 4 => 15,
            $weekNumber === 3 => 10,
            $weekNumber === 2 => 5,
            default => 0,
        };

        foreach ($sessions as &$session) {
            foreach ($session['exercises'] as $index => &$exercise) {
                $exercise['sets'] = $this->boundedInt(
                    (int) ($exercise['sets'] ?? 3) + ($index === 0 ? $setBump : max(0, $setBump - 1)),
                    1,
                    8,
                    3
                );
                $exercise['reps'] = $this->increaseRepTarget((string) ($exercise['reps'] ?? '8-12'), $repBump);
                $exercise['rest_seconds'] = $this->boundedInt(
                    (int) ($exercise['rest_seconds'] ?? 60) - $restReduction,
                    30,
                    300,
                    60
                );
            }
            unset($exercise);
        }
        unset($session);

        return $sessions;
    }

    private function forceWorkoutVariation(array $sessions, int $weekNumber): array
    {
        foreach ($sessions as $sessionIndex => &$session) {
            if (!is_array($session['exercises'] ?? null) || $session['exercises'] === []) {
                $session['exercises'] = $this->fallbackWorkoutExercises((string) ($session['focus'] ?? ''), $weekNumber);
            }

            if (isset($session['exercises'][0])) {
                $session['exercises'][0]['exercise_name'] = $this->workoutExerciseVariationName(
                    (string) ($session['exercises'][0]['exercise_name'] ?? 'Primary Exercise'),
                    $weekNumber,
                    $sessionIndex
                );
                $session['exercises'][0]['sets'] = $this->boundedInt(
                    (int) ($session['exercises'][0]['sets'] ?? 3) + 1,
                    1,
                    8,
                    3
                );
                $session['exercises'][0]['reps'] = $this->increaseRepTarget(
                    (string) ($session['exercises'][0]['reps'] ?? '8-12'),
                    1
                );
            }

            $session['notes'] = $this->mergeNotes([
                (string) ($session['notes'] ?? ''),
                'Session structure updated to avoid repeating previous week patterns.',
            ], 700);
        }
        unset($session);

        return $sessions;
    }

    private function workoutWeekSignature(array $sessions): string
    {
        $parts = [];
        foreach ($sessions as $session) {
            $exerciseParts = [];
            foreach (($session['exercises'] ?? []) as $exercise) {
                $exerciseParts[] = strtolower(trim((string) ($exercise['exercise_name'] ?? '')))
                    . '|s' . (int) ($exercise['sets'] ?? 0)
                    . '|r' . strtolower(trim((string) ($exercise['reps'] ?? '')))
                    . '|rest' . (int) ($exercise['rest_seconds'] ?? 0);
            }
            $parts[] = strtolower(trim((string) ($session['focus'] ?? ''))) . ':' . implode(',', $exerciseParts);
        }

        return implode('||', $parts);
    }

    private function normalizeWorkoutExercises(mixed $value): array
    {
        $rawExercises = is_array($value) ? $value : [];
        $exercises = [];

        foreach ($rawExercises as $rawExercise) {
            if (!is_array($rawExercise)) {
                continue;
            }

            $exerciseName = $this->sanitizeString((string) ($rawExercise['exercise_name'] ?? ''), 120);
            if ($exerciseName === '') {
                continue;
            }

            $exercises[] = [
                'exercise_name' => $exerciseName,
                'sets' => $this->boundedInt($rawExercise['sets'] ?? 3, 1, 8, 3),
                'reps' => $this->sanitizeString((string) ($rawExercise['reps'] ?? '8-12'), 30),
                'rest_seconds' => $this->boundedInt($rawExercise['rest_seconds'] ?? 60, 15, 300, 60),
            ];

            if (count($exercises) >= 8) {
                break;
            }
        }

        if ($exercises !== []) {
            return $exercises;
        }

        return [
            ['exercise_name' => 'Goblet Squat', 'sets' => 3, 'reps' => '10-12', 'rest_seconds' => 60],
            ['exercise_name' => 'Incline Push-Up', 'sets' => 3, 'reps' => '8-12', 'rest_seconds' => 60],
            ['exercise_name' => 'Lat Pulldown', 'sets' => 3, 'reps' => '10-12', 'rest_seconds' => 75],
        ];
    }

    private function normalizeNutritionPlan(array $aiPlan, array $request, bool $takesCreatine): array
    {
        $root = is_array($aiPlan['dietPlan'] ?? null) ? $aiPlan['dietPlan'] : $aiPlan;
        $goal = $this->normalizeGoal((string) ($root['goal'] ?? $request['goal'] ?? 'maintain'));
        $durationWeeks = $this->boundedInt(
            $root['durationWeeks'] ?? $root['duration_weeks'] ?? $request['duration_weeks'] ?? 4,
            4,
            12,
            4
        );
        $mealsPerDay = $this->boundedInt($request['meals_per_day'] ?? 4, 2, 6, 4);
        $baseCalories = $this->boundedInt($root['dailyCalories'] ?? $root['daily_calories'] ?? 2200, 1200, 4500, 2200);
        $rawWeeks = is_array($root['weeks'] ?? null) ? $root['weeks'] : [];

        $blockTemplates = [];
        $previousBlockSignature = null;
        for ($weekNumber = 1; $weekNumber <= $durationWeeks; $weekNumber++) {
            $blockId = intdiv($weekNumber - 1, 2) + 1;
            if (isset($blockTemplates[$blockId])) {
                continue;
            }

            $sourceWeekNumber = (($blockId - 1) * 2) + 1;
            $rawWeek = $this->resolveWeekPayload($rawWeeks, $sourceWeekNumber);
            $templateDays = $this->normalizeDietWeekDays($rawWeek['days'] ?? null, $mealsPerDay, $baseCalories);
            $signature = $this->nutritionBlockSignature($templateDays);

            if ($previousBlockSignature !== null && $signature === $previousBlockSignature) {
                $templateDays = $this->forceNutritionBlockVariation($templateDays, $blockId, $mealsPerDay, $baseCalories);
                $signature = $this->nutritionBlockSignature($templateDays);
            }

            $blockTemplates[$blockId] = $templateDays;
            $previousBlockSignature = $signature;
        }

        $days = [];
        $baseDate = new DateTimeImmutable('today');
        for ($weekNumber = 1; $weekNumber <= $durationWeeks; $weekNumber++) {
            $blockId = intdiv($weekNumber - 1, 2) + 1;
            $weekCalories = $this->caloriesForWeek($baseCalories, $goal, $weekNumber);
            $phaseNote = $this->nutritionPhaseNote($goal, $weekNumber);
            $templateDays = $blockTemplates[$blockId] ?? $this->normalizeDietWeekDays([], $mealsPerDay, $weekCalories);

            for ($dayIndex = 0; $dayIndex < 7; $dayIndex++) {
                $templateDay = is_array($templateDays[$dayIndex] ?? null) ? $templateDays[$dayIndex] : [
                    'day_name' => $this->defaultDayName($dayIndex),
                    'notes' => '',
                    'meals' => $this->normalizeNutritionMeals([], $mealsPerDay, $weekCalories),
                ];

                $dayDate = $baseDate->modify('+' . ((($weekNumber - 1) * 7) + $dayIndex) . ' day');
                $meals = $this->scaleMealsToCalories(
                    is_array($templateDay['meals'] ?? null) ? $templateDay['meals'] : [],
                    $mealsPerDay,
                    $weekCalories
                );

                $days[] = [
                    'day_date' => $dayDate->format('Y-m-d'),
                    'notes' => $this->mergeNotes([
                        (string) ($templateDay['notes'] ?? ''),
                        $phaseNote,
                        $takesCreatine ? self::HYDRATION_CREATINE : self::HYDRATION_STANDARD,
                    ], 700),
                    'meals' => $meals,
                ];
            }
        }

        $protein = $this->boundedInt(
            $root['proteinGrams'] ?? $root['protein_grams'] ?? (int) round(($baseCalories * 0.3) / 4),
            60,
            320,
            140
        );
        $carbs = $this->boundedInt(
            $root['carbsGrams'] ?? $root['carbs_grams'] ?? (int) round(($baseCalories * 0.4) / 4),
            80,
            550,
            230
        );
        $fat = $this->boundedInt(
            $root['fatGrams'] ?? $root['fat_grams'] ?? (int) round(($baseCalories * 0.3) / 9),
            30,
            180,
            70
        );

        return [
            'title' => $this->sanitizeString(
                (string) ($root['planTitle'] ?? $root['title'] ?? 'Progressive Coaching Nutrition Plan'),
                150
            ),
            'daily_calories' => $baseCalories,
            'protein_grams' => $protein,
            'carbs_grams' => $carbs,
            'fat_grams' => $fat,
            'generated_by' => 'openai-' . $this->model,
            'days' => $days,
        ];
    }

    private function normalizeDietWeekDays(mixed $value, int $mealsPerDay, int $targetCalories): array
    {
        $rawDays = is_array($value) ? array_values($value) : [];
        $days = [];

        for ($dayIndex = 0; $dayIndex < 7; $dayIndex++) {
            $rawDay = is_array($rawDays[$dayIndex] ?? null) ? $rawDays[$dayIndex] : [];
            $days[] = [
                'day_name' => $this->sanitizeString(
                    (string) ($rawDay['dayName'] ?? $rawDay['day_name'] ?? $this->defaultDayName($dayIndex)),
                    20
                ),
                'notes' => $this->sanitizeString((string) ($rawDay['notes'] ?? ''), 400),
                'meals' => $this->normalizeNutritionMeals($rawDay['meals'] ?? null, $mealsPerDay, $targetCalories),
            ];
        }

        return $days;
    }

    private function forceNutritionBlockVariation(
        array $days,
        int $blockId,
        int $mealsPerDay,
        int $targetCalories
    ): array {
        foreach ($days as $dayIndex => &$day) {
            $meals = is_array($day['meals'] ?? null) ? $day['meals'] : [];
            if ($meals === []) {
                $meals = $this->normalizeNutritionMeals([], $mealsPerDay, $targetCalories);
            }

            foreach ($meals as $mealIndex => &$meal) {
                $fallbackName = (string) ($meal['name'] ?? ucfirst((string) ($meal['meal_type'] ?? 'meal')));
                $mealType = strtolower((string) ($meal['meal_type'] ?? 'snack'));
                $meal['name'] = $this->nutritionAlternativeMealName($mealType, $blockId, $dayIndex, $mealIndex, $fallbackName);
                $meal['instructions'] = $this->mergeNotes([
                    (string) ($meal['instructions'] ?? ''),
                    'Second nutrition block variation for continued adherence and progression.',
                ], 500);
            }
            unset($meal);

            $day['meals'] = $meals;
            $day['notes'] = $this->mergeNotes([
                (string) ($day['notes'] ?? ''),
                'Meals varied for new 2-week nutrition block.',
            ], 400);
        }
        unset($day);

        return $days;
    }

    private function nutritionBlockSignature(array $days): string
    {
        $parts = [];
        foreach ($days as $day) {
            $mealNames = [];
            foreach (($day['meals'] ?? []) as $meal) {
                $mealNames[] = strtolower(trim((string) ($meal['name'] ?? '')));
            }
            $parts[] = implode('|', $mealNames);
        }

        return implode('||', $parts);
    }

    private function scaleMealsToCalories(array $meals, int $mealsPerDay, int $targetCalories): array
    {
        if ($meals === []) {
            return $this->normalizeNutritionMeals([], $mealsPerDay, $targetCalories);
        }

        $currentCalories = 0;
        foreach ($meals as $meal) {
            $currentCalories += (int) ($meal['calories'] ?? 0);
        }

        if ($currentCalories <= 0) {
            return $this->normalizeNutritionMeals([], $mealsPerDay, $targetCalories);
        }

        $factor = $targetCalories / $currentCalories;
        $scaled = [];

        foreach ($meals as $meal) {
            $calories = $this->boundedInt(
                (int) round(((int) ($meal['calories'] ?? 0)) * $factor),
                120,
                1400,
                max(120, (int) floor($targetCalories / max(1, $mealsPerDay)))
            );

            $scaled[] = [
                'name' => $this->sanitizeString((string) ($meal['name'] ?? 'Meal'), 120),
                'meal_type' => $this->normalizeMealType((string) ($meal['meal_type'] ?? 'snack')),
                'calories' => $calories,
                'protein_grams' => $this->boundedInt((int) round(((int) ($meal['protein_grams'] ?? 20)) * $factor), 8, 120, 25),
                'carbs_grams' => $this->boundedInt((int) round(((int) ($meal['carbs_grams'] ?? 30)) * $factor), 10, 180, 40),
                'fat_grams' => $this->boundedInt((int) round(((int) ($meal['fat_grams'] ?? 10)) * $factor), 5, 80, 15),
                'instructions' => $this->sanitizeString((string) ($meal['instructions'] ?? ''), 600),
            ];
        }

        return $scaled;
    }

    private function normalizeNutritionMeals(mixed $value, int $mealsPerDay, int $dailyCalories): array
    {
        $rawMeals = is_array($value) ? array_values($value) : [];
        $mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
        $perMealCalories = max(220, (int) floor($dailyCalories / max(1, $mealsPerDay)));
        $meals = [];

        for ($i = 0; $i < $mealsPerDay; $i++) {
            $rawMeal = is_array($rawMeals[$i] ?? null) ? $rawMeals[$i] : [];
            $mealType = $this->normalizeMealType((string) ($rawMeal['meal_type'] ?? $mealTypes[min($i, count($mealTypes) - 1)]));
            $calories = $this->boundedInt($rawMeal['calories'] ?? $perMealCalories, 120, 1400, $perMealCalories);

            $meals[] = [
                'name' => $this->sanitizeString((string) ($rawMeal['name'] ?? ucfirst($mealType) . ' Meal'), 120),
                'meal_type' => $mealType,
                'calories' => $calories,
                'protein_grams' => $this->boundedInt($rawMeal['protein_grams'] ?? (int) round($calories * 0.08), 8, 120, 25),
                'carbs_grams' => $this->boundedInt($rawMeal['carbs_grams'] ?? (int) round($calories * 0.12), 10, 180, 40),
                'fat_grams' => $this->boundedInt($rawMeal['fat_grams'] ?? (int) round($calories * 0.04), 5, 80, 15),
                'instructions' => $this->sanitizeString((string) ($rawMeal['instructions'] ?? ''), 600),
            ];
        }

        return $meals;
    }

    private function buildWorkoutPrompt(bool $takesCreatine): string
    {
        $hydrationLine = $takesCreatine
            ? '- User consumes creatine. Include hydration advice: "Increase water intake to at least 3-4 liters per day".'
            : '- User does not consume creatine. Use standard hydration advice only.';

        return implode("\n", [
            'You are an expert strength coach creating safe progressive programs.',
            'Return valid JSON only. No markdown. No extra text.',
            'Create a multi-week workout program with minimum 4 weeks.',
            'CRITICAL WORKOUT RULES:',
            '- Each week must be a NEW plan.',
            '- Do NOT duplicate Week 1 into other weeks.',
            '- Week 1: base level adapted to user.',
            '- Week 2: slight progression.',
            '- Week 3: more challenging.',
            '- Week 4: highest safe intensity.',
            '- Use progression via reps, sets, duration, intensity, or exercise variation.',
            '- Keep exercises safe and realistic. Avoid dangerous or extreme movements.',
            $hydrationLine,
            'JSON structure must match schema exactly with workoutPlan.programTitle, workoutPlan.goal, workoutPlan.weeks[].',
        ]);
    }

    private function buildNutritionPrompt(bool $takesCreatine): string
    {
        $hydrationLine = $takesCreatine
            ? '- User consumes creatine. Include hydration advice: "Increase water intake to at least 3-4 liters per day".'
            : '- User does not consume creatine. Include standard hydration advice.';

        return implode("\n", [
            'You are an expert sports nutrition coach creating realistic plans.',
            'Return valid JSON only. No markdown. No extra text.',
            'Create a multi-week nutrition plan with minimum 4 weeks.',
            'CRITICAL NUTRITION RULES:',
            '- Week 1 and Week 2 must use the same nutrition block.',
            '- Week 3 and Week 4 must use a NEW nutrition block.',
            '- Do not repeat the same meals across all weeks.',
            '- Change meals between 2-week blocks while keeping realistic consistency.',
            '- Calorie progression after week 2:',
            '  lose_weight => slight reduction.',
            '  gain_muscle => slight increase.',
            '  maintain => small variation only.',
            '- Reflect realistic gradual body evolution.',
            '- Avoid extreme restriction or unsafe protocols.',
            $hydrationLine,
            'JSON structure must match schema exactly with dietPlan.planTitle, dietPlan.goal, dietPlan.dailyCalories, dietPlan.weeks[].',
        ]);
    }

    private function workoutSchema(): array
    {
        return [
            'type' => 'object',
            'additionalProperties' => false,
            'required' => ['workoutPlan'],
            'properties' => [
                'workoutPlan' => [
                    'type' => 'object',
                    'additionalProperties' => false,
                    'required' => ['programTitle', 'goal', 'weeks'],
                    'properties' => [
                        'programTitle' => ['type' => 'string'],
                        'goal' => ['type' => 'string'],
                        'weeks' => [
                            'type' => 'array',
                            'minItems' => 4,
                            'items' => [
                                'type' => 'object',
                                'additionalProperties' => false,
                                'required' => ['weekNumber', 'sessions'],
                                'properties' => [
                                    'weekNumber' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 12],
                                    'sessions' => [
                                        'type' => 'array',
                                        'minItems' => 1,
                                        'items' => [
                                            'type' => 'object',
                                            'additionalProperties' => false,
                                            'required' => ['sessionTitle', 'focus', 'intensity', 'notes', 'exercises'],
                                            'properties' => [
                                                'sessionTitle' => ['type' => 'string'],
                                                'focus' => ['type' => 'string'],
                                                'intensity' => ['type' => 'string'],
                                                'notes' => ['type' => 'string'],
                                                'exercises' => [
                                                    'type' => 'array',
                                                    'minItems' => 3,
                                                    'items' => [
                                                        'type' => 'object',
                                                        'additionalProperties' => false,
                                                        'required' => ['exercise_name', 'sets', 'reps', 'rest_seconds'],
                                                        'properties' => [
                                                            'exercise_name' => ['type' => 'string'],
                                                            'sets' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 8],
                                                            'reps' => ['type' => 'string'],
                                                            'rest_seconds' => ['type' => 'integer', 'minimum' => 15, 'maximum' => 300],
                                                        ],
                                                    ],
                                                ],
                                            ],
                                        ],
                                    ],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ];
    }

    private function nutritionSchema(): array
    {
        return [
            'type' => 'object',
            'additionalProperties' => false,
            'required' => ['dietPlan'],
            'properties' => [
                'dietPlan' => [
                    'type' => 'object',
                    'additionalProperties' => false,
                    'required' => ['planTitle', 'goal', 'dailyCalories', 'weeks'],
                    'properties' => [
                        'planTitle' => ['type' => 'string'],
                        'goal' => ['type' => 'string'],
                        'dailyCalories' => ['type' => 'integer', 'minimum' => 1200, 'maximum' => 4500],
                        'weeks' => [
                            'type' => 'array',
                            'minItems' => 4,
                            'items' => [
                                'type' => 'object',
                                'additionalProperties' => false,
                                'required' => ['weekNumber', 'days'],
                                'properties' => [
                                    'weekNumber' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 12],
                                    'days' => [
                                        'type' => 'array',
                                        'minItems' => 7,
                                        'maxItems' => 7,
                                        'items' => [
                                            'type' => 'object',
                                            'additionalProperties' => false,
                                            'required' => ['dayName', 'notes', 'meals'],
                                            'properties' => [
                                                'dayName' => ['type' => 'string'],
                                                'notes' => ['type' => 'string'],
                                                'meals' => [
                                                    'type' => 'array',
                                                    'minItems' => 2,
                                                    'items' => [
                                                        'type' => 'object',
                                                        'additionalProperties' => false,
                                                        'required' => [
                                                            'name',
                                                            'meal_type',
                                                            'calories',
                                                            'protein_grams',
                                                            'carbs_grams',
                                                            'fat_grams',
                                                            'instructions',
                                                        ],
                                                        'properties' => [
                                                            'name' => ['type' => 'string'],
                                                            'meal_type' => ['type' => 'string', 'enum' => ['breakfast', 'lunch', 'dinner', 'snack']],
                                                            'calories' => ['type' => 'integer', 'minimum' => 120, 'maximum' => 1400],
                                                            'protein_grams' => ['type' => 'integer', 'minimum' => 8, 'maximum' => 120],
                                                            'carbs_grams' => ['type' => 'integer', 'minimum' => 10, 'maximum' => 180],
                                                            'fat_grams' => ['type' => 'integer', 'minimum' => 5, 'maximum' => 80],
                                                            'instructions' => ['type' => 'string'],
                                                        ],
                                                    ],
                                                ],
                                            ],
                                        ],
                                    ],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ];
    }

    private function resolveWeekPayload(array $weeks, int $weekNumber): array
    {
        foreach ($weeks as $candidate) {
            if (!is_array($candidate)) {
                continue;
            }

            $candidateNumber = (int) ($candidate['weekNumber'] ?? $candidate['week_number'] ?? 0);
            if ($candidateNumber === $weekNumber) {
                return $candidate;
            }
        }

        $fallback = $weeks[$weekNumber - 1] ?? null;
        return is_array($fallback) ? $fallback : [];
    }

    private function workoutProgressionNote(int $weekNumber): string
    {
        return match (true) {
            $weekNumber >= 4 => 'Week 4 progression: highest safe intensity while preserving good form.',
            $weekNumber === 3 => 'Week 3 progression: training demand increased with controlled overload.',
            $weekNumber === 2 => 'Week 2 progression: slight increase from base week.',
            default => 'Week 1 baseline: establish form and sustainable effort.',
        };
    }

    private function caloriesForWeek(int $baseCalories, string $goal, int $weekNumber): int
    {
        if ($weekNumber <= 2) {
            return $baseCalories;
        }

        return match ($goal) {
            'lose_weight' => max(1200, $baseCalories - 150),
            'gain_muscle' => min(4500, $baseCalories + 150),
            default => min(4500, max(1200, $baseCalories + (($weekNumber % 2 === 1) ? 50 : 0))),
        };
    }

    private function nutritionPhaseNote(string $goal, int $weekNumber): string
    {
        if ($weekNumber <= 2) {
            return 'Phase 1 (Weeks 1-2): foundational nutrition block to build consistency.';
        }

        return match ($goal) {
            'lose_weight' => 'Phase 2 (Weeks 3-4): slight calorie reduction after week 2, assuming gradual weight decrease.',
            'gain_muscle' => 'Phase 2 (Weeks 3-4): slight calorie increase after week 2, assuming gradual weight increase.',
            default => 'Phase 2 (Weeks 3-4): small calorie variation for maintenance and adherence.',
        };
    }

    private function fallbackWorkoutFocus(int $dayIndex): string
    {
        $pool = [
            'Upper Body Strength',
            'Lower Body Strength',
            'Push Pull Hypertrophy',
            'Conditioning and Core',
            'Full Body Strength',
            'Mobility and Stability',
            'Mixed Functional Training',
        ];

        return $pool[$dayIndex % count($pool)];
    }

    private function fallbackWorkoutExercises(string $focus, int $weekNumber): array
    {
        $base = [
            ['exercise_name' => 'Goblet Squat', 'sets' => 3, 'reps' => '10-12', 'rest_seconds' => 60],
            ['exercise_name' => 'Incline Push-Up', 'sets' => 3, 'reps' => '8-12', 'rest_seconds' => 60],
            ['exercise_name' => 'Lat Pulldown', 'sets' => 3, 'reps' => '10-12', 'rest_seconds' => 75],
            ['exercise_name' => 'Romanian Deadlift', 'sets' => 3, 'reps' => '8-10', 'rest_seconds' => 90],
        ];

        if (stripos($focus, 'conditioning') !== false) {
            $base = [
                ['exercise_name' => 'Bike Intervals', 'sets' => 6, 'reps' => '30s', 'rest_seconds' => 45],
                ['exercise_name' => 'Plank', 'sets' => 3, 'reps' => '45s', 'rest_seconds' => 45],
                ['exercise_name' => 'Walking Lunges', 'sets' => 3, 'reps' => '10/leg', 'rest_seconds' => 60],
            ];
        }

        $repBump = max(0, $weekNumber - 1);
        foreach ($base as &$exercise) {
            $exercise['reps'] = $this->increaseRepTarget((string) $exercise['reps'], $repBump);
        }
        unset($exercise);

        return array_slice($base, 0, 6);
    }

    private function workoutExerciseVariationName(string $exerciseName, int $weekNumber, int $sessionIndex): string
    {
        $map = [
            'goblet squat' => ['Front Squat', 'Bulgarian Split Squat'],
            'incline push-up' => ['Flat Push-Up', 'Dumbbell Floor Press'],
            'lat pulldown' => ['Assisted Pull-Up', 'Single Arm Cable Row'],
            'romanian deadlift' => ['Trap Bar Deadlift', 'Single Leg Romanian Deadlift'],
            'walking lunges' => ['Reverse Lunge', 'Step Up'],
            'plank' => ['Plank with Reach', 'Dead Bug Hold'],
            'bike intervals' => ['Rowing Intervals', 'Ski Erg Intervals'],
        ];

        $key = strtolower(trim($exerciseName));
        if (isset($map[$key])) {
            $variants = $map[$key];
            return $variants[($weekNumber + $sessionIndex) % count($variants)];
        }

        return $exerciseName . ' variation';
    }

    private function nutritionAlternativeMealName(
        string $mealType,
        int $blockId,
        int $dayIndex,
        int $mealIndex,
        string $fallbackName
    ): string {
        $pool = [
            'breakfast' => [
                'Greek Yogurt Berry Bowl',
                'Veggie Omelet and Toast',
                'Overnight Oats with Chia',
                'Protein Pancakes and Fruit',
            ],
            'lunch' => [
                'Chicken Quinoa Salad',
                'Turkey Rice Bowl',
                'Tuna Pasta Salad',
                'Lean Beef Wrap Plate',
            ],
            'dinner' => [
                'Salmon Sweet Potato Plate',
                'Chicken Stir Fry with Rice',
                'Lean Beef and Vegetables',
                'Baked Cod with Couscous',
            ],
            'snack' => [
                'Protein Shake and Banana',
                'Cottage Cheese and Berries',
                'Hummus with Veggie Sticks',
                'Nuts and Apple Slices',
            ],
        ];

        if (!isset($pool[$mealType])) {
            return $fallbackName . ' variation';
        }

        $options = $pool[$mealType];
        $index = ($blockId + $dayIndex + $mealIndex) % count($options);
        $candidate = $options[$index];

        if (strtolower(trim($candidate)) === strtolower(trim($fallbackName))) {
            $candidate = $options[($index + 1) % count($options)];
        }

        return $candidate;
    }

    private function increaseRepTarget(string $reps, int $bump): string
    {
        if ($bump <= 0) {
            return $reps;
        }

        if (preg_match('/^\s*(\d+)\s*-\s*(\d+)\s*$/', $reps, $matches) === 1) {
            $low = min(30, ((int) $matches[1]) + $bump);
            $high = min(35, ((int) $matches[2]) + $bump);
            return $low . '-' . $high;
        }

        if (preg_match('/^\s*(\d+)\s*$/', $reps, $matches) === 1) {
            return (string) min(35, ((int) $matches[1]) + $bump);
        }

        if (preg_match('/^\s*(\d+)\s*s\s*$/i', $reps, $matches) === 1) {
            return min(180, ((int) $matches[1]) + ($bump * 5)) . 's';
        }

        $updated = preg_replace_callback(
            '/\d+/',
            static fn (array $match): string => (string) min(35, ((int) $match[0]) + $bump),
            $reps,
            2
        );

        return is_string($updated) && $updated !== '' ? $updated : $reps;
    }

    private function defaultDayName(int $index): string
    {
        $names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        return $names[$index % 7];
    }

    private function normalizeMealType(string $mealType): string
    {
        $normalized = strtolower(trim($mealType));
        if (!in_array($normalized, ['breakfast', 'lunch', 'dinner', 'snack'], true)) {
            return 'snack';
        }

        return $normalized;
    }

    private function mergeNotes(array $parts, int $maxLength): string
    {
        $result = [];
        $seen = [];

        foreach ($parts as $part) {
            $sentence = trim((string) $part);
            if ($sentence === '') {
                continue;
            }

            if (preg_match('/[.!?]$/', $sentence) !== 1) {
                $sentence .= '.';
            }

            $key = strtolower($sentence);
            if (isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;
            $result[] = $sentence;
        }

        return $this->sanitizeString(implode(' ', $result), $maxLength);
    }

    private function jsonEncode(array $value): string
    {
        try {
            return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        } catch (JsonException $exception) {
            throw new AiServiceException('Failed to encode AI request payload.', 500, $exception);
        }
    }

    private function sanitizeString(string $value, int $maxLength): string
    {
        $trimmed = trim($value);
        if ($trimmed === '') {
            return '';
        }

        return mb_substr($trimmed, 0, $maxLength);
    }

    private function boundedInt(mixed $value, int $min, int $max, int $default): int
    {
        if (!is_numeric($value)) {
            return $default;
        }

        $int = (int) round((float) $value);
        if ($int < $min) {
            return $min;
        }

        if ($int > $max) {
            return $max;
        }

        return $int;
    }

    private function normalizeGoal(string $goal): string
    {
        $normalized = strtolower(trim($goal));

        return match ($normalized) {
            'lose_weight', 'fat_loss' => 'lose_weight',
            'gain_muscle', 'muscle_gain' => 'gain_muscle',
            default => 'maintain',
        };
    }

    private function toBoolean(mixed $value): bool
    {
        if (is_bool($value)) {
            return $value;
        }

        if (is_int($value)) {
            return $value === 1;
        }

        if (is_string($value)) {
            $normalized = strtolower(trim($value));
            return in_array($normalized, ['1', 'true', 'yes', 'on'], true);
        }

        return false;
    }

    private function resolveCaBundlePath(string $configuredPath): ?string
    {
        if ($configuredPath !== '' && is_file($configuredPath)) {
            return $configuredPath;
        }

        $candidates = [
            (string) ini_get('curl.cainfo'),
            (string) ini_get('openssl.cafile'),
            'C:\Program Files\Git\usr\ssl\certs\ca-bundle.crt',
            'C:\Program Files\Git\mingw64\ssl\certs\ca-bundle.crt',
            'C:\xampp\apache\bin\curl-ca-bundle.crt',
            'C:\xampp\php\extras\ssl\cacert.pem',
            'C:\php\extras\ssl\cacert.pem',
        ];

        foreach ($candidates as $candidate) {
            $candidate = trim($candidate);
            if ($candidate !== '' && is_file($candidate)) {
                return $candidate;
            }
        }

        return null;
    }
}
