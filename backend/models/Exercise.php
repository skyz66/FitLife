<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\BaseModel;
use PDO;

final class Exercise extends BaseModel
{
    public function list(int $page = 1, int $perPage = 20): array
    {
        $page = max(1, $page);
        $perPage = max(1, min(100, $perPage));
        $offset = ($page - 1) * $perPage;

        $statement = $this->db->prepare(
            'SELECT * FROM exercises ORDER BY id DESC LIMIT :limit OFFSET :offset'
        );
        $statement->bindValue(':limit', $perPage, PDO::PARAM_INT);
        $statement->bindValue(':offset', $offset, PDO::PARAM_INT);
        $statement->execute();

        $total = (int) ($this->db->query('SELECT COUNT(*) AS total FROM exercises')->fetch()['total'] ?? 0);

        return [
            'items' => $statement->fetchAll(),
            'total' => $total,
            'page' => $page,
            'per_page' => $perPage,
        ];
    }

    public function create(array $input): array
    {
        $statement = $this->db->prepare(
            'INSERT INTO exercises (name, muscle_group, equipment, difficulty, instructions, is_active)
             VALUES (:name, :muscle_group, :equipment, :difficulty, :instructions, :is_active)'
        );
        $statement->execute([
            'name' => $input['name'],
            'muscle_group' => $input['muscle_group'] ?? null,
            'equipment' => $input['equipment'] ?? null,
            'difficulty' => $input['difficulty'] ?? 'beginner',
            'instructions' => $input['instructions'] ?? null,
            'is_active' => isset($input['is_active']) ? (int) ((bool) $input['is_active']) : 1,
        ]);

        return $this->findById((int) $this->db->lastInsertId()) ?? [];
    }

    public function update(int $id, array $input): ?array
    {
        $allowedFields = ['name', 'muscle_group', 'equipment', 'difficulty', 'instructions', 'is_active'];
        $updates = [];
        $params = ['id' => $id];

        foreach ($allowedFields as $field) {
            if (!array_key_exists($field, $input)) {
                continue;
            }
            $updates[] = $field . ' = :' . $field;
            $params[$field] = $field === 'is_active' ? (int) ((bool) $input[$field]) : $input[$field];
        }

        if ($updates === []) {
            return $this->findById($id);
        }

        $sql = 'UPDATE exercises SET ' . implode(', ', $updates) . ', updated_at = CURRENT_TIMESTAMP WHERE id = :id';
        $statement = $this->db->prepare($sql);
        $statement->execute($params);

        return $statement->rowCount() > 0 ? $this->findById($id) : null;
    }

    public function delete(int $id): bool
    {
        $statement = $this->db->prepare('DELETE FROM exercises WHERE id = :id');
        $statement->execute(['id' => $id]);

        return $statement->rowCount() > 0;
    }

    private function findById(int $id): ?array
    {
        $statement = $this->db->prepare('SELECT * FROM exercises WHERE id = :id LIMIT 1');
        $statement->execute(['id' => $id]);
        $row = $statement->fetch();

        return $row === false ? null : $row;
    }
}

