<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\BaseModel;
use Throwable;

final class WorkoutPlan extends BaseModel
{
    public function createGeneratedPlan(int $userId, array $plan): array
    {
        try {
            $this->db->beginTransaction();

            $archiveStatement = $this->db->prepare(
                "UPDATE workout_plans
                 SET status = 'archived', updated_at = CURRENT_TIMESTAMP
                 WHERE user_id = :user_id AND status = 'active'"
            );
            $archiveStatement->execute(['user_id' => $userId]);

            $planStatement = $this->db->prepare(
                "INSERT INTO workout_plans (user_id, title, goal, duration_weeks, status, generated_by)
                 VALUES (:user_id, :title, :goal, :duration_weeks, 'active', :generated_by)"
            );
            $planStatement->execute([
                'user_id' => $userId,
                'title' => $plan['title'],
                'goal' => $plan['goal'],
                'duration_weeks' => $plan['duration_weeks'],
                'generated_by' => $plan['generated_by'] ?? 'ai-service',
            ]);
            $planId = (int) $this->db->lastInsertId();

            foreach ($plan['sessions'] as $session) {
                $sessionStatement = $this->db->prepare(
                    'INSERT INTO workout_sessions (plan_id, user_id, session_date, focus, notes, is_completed)
                     VALUES (:plan_id, :user_id, :session_date, :focus, :notes, 0)'
                );
                $sessionStatement->execute([
                    'plan_id' => $planId,
                    'user_id' => $userId,
                    'session_date' => $session['session_date'],
                    'focus' => $session['focus'],
                    'notes' => $session['notes'] ?? null,
                ]);
                $sessionId = (int) $this->db->lastInsertId();

                $order = 1;
                foreach ($session['exercises'] as $exercise) {
                    $exerciseStatement = $this->db->prepare(
                        'INSERT INTO workout_exercises (session_id, exercise_name, sets, reps, rest_seconds, order_index)
                         VALUES (:session_id, :exercise_name, :sets, :reps, :rest_seconds, :order_index)'
                    );
                    $exerciseStatement->execute([
                        'session_id' => $sessionId,
                        'exercise_name' => $exercise['exercise_name'],
                        'sets' => $exercise['sets'],
                        'reps' => $exercise['reps'],
                        'rest_seconds' => $exercise['rest_seconds'],
                        'order_index' => $order++,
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
            "SELECT * FROM workout_plans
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

    public function getHistoryByUser(int $userId): array
    {
        $statement = $this->db->prepare(
            "SELECT
                wp.id,
                wp.title,
                wp.goal,
                wp.duration_weeks,
                wp.status,
                wp.generated_by,
                wp.created_at,
                wp.updated_at,
                COUNT(ws.id) AS sessions_count,
                SUM(CASE WHEN ws.is_completed = 1 THEN 1 ELSE 0 END) AS completed_sessions
             FROM workout_plans wp
             LEFT JOIN workout_sessions ws ON ws.plan_id = wp.id
             WHERE wp.user_id = :user_id
             GROUP BY wp.id
             ORDER BY wp.created_at DESC"
        );
        $statement->execute(['user_id' => $userId]);
        $rows = $statement->fetchAll();

        foreach ($rows as &$row) {
            $row['sessions_count'] = (int) $row['sessions_count'];
            $row['completed_sessions'] = (int) $row['completed_sessions'];
        }

        return $rows;
    }

    public function markSessionCompleted(int $sessionId, int $userId): bool
    {
        $statement = $this->db->prepare(
            'UPDATE workout_sessions
             SET is_completed = 1, completed_at = CURRENT_TIMESTAMP
             WHERE id = :id AND user_id = :user_id'
        );
        $statement->execute([
            'id' => $sessionId,
            'user_id' => $userId,
        ]);

        return $statement->rowCount() > 0;
    }

    private function findPlanById(int $planId): ?array
    {
        $planStatement = $this->db->prepare('SELECT * FROM workout_plans WHERE id = :id LIMIT 1');
        $planStatement->execute(['id' => $planId]);
        $plan = $planStatement->fetch();

        if ($plan === false) {
            return null;
        }

        $sessionsStatement = $this->db->prepare(
            'SELECT * FROM workout_sessions WHERE plan_id = :plan_id ORDER BY session_date ASC, id ASC'
        );
        $sessionsStatement->execute(['plan_id' => $planId]);
        $sessions = $sessionsStatement->fetchAll();

        foreach ($sessions as &$session) {
            $exercisesStatement = $this->db->prepare(
                'SELECT * FROM workout_exercises WHERE session_id = :session_id ORDER BY order_index ASC, id ASC'
            );
            $exercisesStatement->execute(['session_id' => $session['id']]);
            $session['exercises'] = $exercisesStatement->fetchAll();
            $session['is_completed'] = (bool) $session['is_completed'];
        }

        $plan['sessions'] = $sessions;

        return $plan;
    }
}
