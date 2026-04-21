<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\BaseModel;

final class WeightEntry extends BaseModel
{
    public function create(int $userId, float $weight, ?string $entryDate = null, ?string $notes = null): array
    {
        $entryDate = $entryDate ?: date('Y-m-d');

        $statement = $this->db->prepare(
            'INSERT INTO weight_entries (user_id, weight, entry_date, notes)
             VALUES (:user_id, :weight, :entry_date, :notes)'
        );
        $statement->execute([
            'user_id' => $userId,
            'weight' => $weight,
            'entry_date' => $entryDate,
            'notes' => $notes,
        ]);

        $id = (int) $this->db->lastInsertId();
        return $this->findById($id) ?? [];
    }

    public function listByUser(int $userId, int $limit = 180): array
    {
        $limit = max(1, min($limit, 1000));
        $statement = $this->db->prepare(
            'SELECT id, user_id, weight, entry_date, notes, created_at
             FROM weight_entries
             WHERE user_id = :user_id
             ORDER BY entry_date ASC, id ASC
             LIMIT :limit'
        );
        $statement->bindValue(':user_id', $userId);
        $statement->bindValue(':limit', $limit, \PDO::PARAM_INT);
        $statement->execute();

        return $statement->fetchAll();
    }

    public function statistics(int $userId): array
    {
        $latestStatement = $this->db->prepare(
            'SELECT weight, entry_date
             FROM weight_entries
             WHERE user_id = :user_id
             ORDER BY entry_date DESC, id DESC
             LIMIT 1'
        );
        $latestStatement->execute(['user_id' => $userId]);
        $latest = $latestStatement->fetch() ?: null;

        $firstStatement = $this->db->prepare(
            'SELECT weight, entry_date
             FROM weight_entries
             WHERE user_id = :user_id
             ORDER BY entry_date ASC, id ASC
             LIMIT 1'
        );
        $firstStatement->execute(['user_id' => $userId]);
        $first = $firstStatement->fetch() ?: null;

        $avgSevenDaysStatement = $this->db->prepare(
            'SELECT AVG(weight) AS avg_weight
             FROM weight_entries
             WHERE user_id = :user_id
             AND entry_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)'
        );
        $avgSevenDaysStatement->execute(['user_id' => $userId]);
        $avgSevenDays = $avgSevenDaysStatement->fetch();

        $countStatement = $this->db->prepare('SELECT COUNT(*) AS total FROM weight_entries WHERE user_id = :user_id');
        $countStatement->execute(['user_id' => $userId]);
        $countRow = $countStatement->fetch();

        $latestWeight = $latest !== null ? (float) $latest['weight'] : null;
        $firstWeight = $first !== null ? (float) $first['weight'] : null;
        $change = ($latestWeight !== null && $firstWeight !== null) ? round($latestWeight - $firstWeight, 2) : null;

        return [
            'entries_count' => (int) ($countRow['total'] ?? 0),
            'latest' => $latest,
            'first' => $first,
            'change' => $change,
            'avg_last_7_days' => isset($avgSevenDays['avg_weight']) && $avgSevenDays['avg_weight'] !== null
                ? round((float) $avgSevenDays['avg_weight'], 2)
                : null,
        ];
    }

    private function findById(int $id): ?array
    {
        $statement = $this->db->prepare('SELECT * FROM weight_entries WHERE id = :id LIMIT 1');
        $statement->execute(['id' => $id]);
        $row = $statement->fetch();

        return $row === false ? null : $row;
    }
}

