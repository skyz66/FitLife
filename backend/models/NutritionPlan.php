<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\BaseModel;
use Throwable;

final class NutritionPlan extends BaseModel
{
    public function createGeneratedPlan(int $userId, array $plan): array
    {
        try {
            $this->db->beginTransaction();

            $archiveStatement = $this->db->prepare(
                "UPDATE nutrition_plans
                 SET status = 'archived', updated_at = CURRENT_TIMESTAMP
                 WHERE user_id = :user_id AND status = 'active'"
            );
            $archiveStatement->execute(['user_id' => $userId]);

            $planStatement = $this->db->prepare(
                "INSERT INTO nutrition_plans (
                    user_id, title, daily_calories, protein_grams, carbs_grams, fat_grams, status, generated_by
                ) VALUES (
                    :user_id, :title, :daily_calories, :protein_grams, :carbs_grams, :fat_grams, 'active', :generated_by
                )"
            );
            $planStatement->execute([
                'user_id' => $userId,
                'title' => $plan['title'],
                'daily_calories' => $plan['daily_calories'],
                'protein_grams' => $plan['protein_grams'],
                'carbs_grams' => $plan['carbs_grams'],
                'fat_grams' => $plan['fat_grams'],
                'generated_by' => $plan['generated_by'] ?? 'ai-service',
            ]);
            $planId = (int) $this->db->lastInsertId();

            foreach ($plan['days'] as $day) {
                $dayStatement = $this->db->prepare(
                    'INSERT INTO nutrition_days (plan_id, day_date, notes)
                     VALUES (:plan_id, :day_date, :notes)'
                );
                $dayStatement->execute([
                    'plan_id' => $planId,
                    'day_date' => $day['day_date'],
                    'notes' => $day['notes'] ?? null,
                ]);
                $dayId = (int) $this->db->lastInsertId();

                foreach ($day['meals'] as $meal) {
                    $mealStatement = $this->db->prepare(
                        'INSERT INTO meals (
                            nutrition_day_id, name, meal_type, calories, protein_grams, carbs_grams, fat_grams, instructions
                        ) VALUES (
                            :nutrition_day_id, :name, :meal_type, :calories, :protein_grams, :carbs_grams, :fat_grams, :instructions
                        )'
                    );
                    $mealStatement->execute([
                        'nutrition_day_id' => $dayId,
                        'name' => $meal['name'],
                        'meal_type' => $meal['meal_type'],
                        'calories' => $meal['calories'],
                        'protein_grams' => $meal['protein_grams'],
                        'carbs_grams' => $meal['carbs_grams'],
                        'fat_grams' => $meal['fat_grams'],
                        'instructions' => $meal['instructions'] ?? null,
                    ]);
                }
            }

            $this->db->commit();

            return $this->findPlanById($planId) ?? [];
        } catch (Throwable $exception) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $exception;
        }
    }

    public function getCurrentByUser(int $userId): ?array
    {
        $statement = $this->db->prepare(
            "SELECT * FROM nutrition_plans
             WHERE user_id = :user_id AND status = 'active'
             ORDER BY created_at DESC
             LIMIT 1"
        );
        $statement->execute(['user_id' => $userId]);
        $plan = $statement->fetch();

        if ($plan === false) {
            return null;
        }

        return $this->findPlanById((int) $plan['id']);
    }

    private function findPlanById(int $planId): ?array
    {
        $planStatement = $this->db->prepare('SELECT * FROM nutrition_plans WHERE id = :id LIMIT 1');
        $planStatement->execute(['id' => $planId]);
        $plan = $planStatement->fetch();
        if ($plan === false) {
            return null;
        }

        $daysStatement = $this->db->prepare('SELECT * FROM nutrition_days WHERE plan_id = :plan_id ORDER BY day_date ASC, id ASC');
        $daysStatement->execute(['plan_id' => $planId]);
        $days = $daysStatement->fetchAll();

        foreach ($days as &$day) {
            $mealsStatement = $this->db->prepare('SELECT * FROM meals WHERE nutrition_day_id = :day_id ORDER BY id ASC');
            $mealsStatement->execute(['day_id' => $day['id']]);
            $day['meals'] = $mealsStatement->fetchAll();
        }

        $plan['days'] = $days;

        return $plan;
    }
}
