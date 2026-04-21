<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\BaseModel;

final class Statistics extends BaseModel
{
    public function adminOverview(): array
    {
        $statement = $this->db->query(
            "SELECT
                (SELECT COUNT(*) FROM users) AS users_total,
                (SELECT COUNT(*) FROM users WHERE role = 'admin') AS admins_total,
                (SELECT COUNT(*) FROM workout_plans WHERE status = 'active') AS active_workout_plans,
                (SELECT COUNT(*) FROM nutrition_plans WHERE status = 'active') AS active_nutrition_plans,
                (SELECT COUNT(*) FROM workout_sessions WHERE is_completed = 1) AS completed_workout_sessions,
                (SELECT COUNT(*) FROM weight_entries) AS weight_entries_total"
        );
        $stats = $statement->fetch() ?: [];

        foreach ($stats as $key => $value) {
            $stats[$key] = (int) $value;
        }

        return $stats;
    }
}

