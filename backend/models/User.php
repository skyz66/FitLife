<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\BaseModel;
use PDO;

final class User extends BaseModel
{
    public function create(array $data): array
    {
        $sql = <<<SQL
            INSERT INTO users (
                full_name, email, password_hash, role, age, sex, height, weight, goal, activity_level
            ) VALUES (
                :full_name, :email, :password_hash, :role, :age, :sex, :height, :weight, :goal, :activity_level
            )
        SQL;

        $statement = $this->db->prepare($sql);
        $statement->execute([
            'full_name' => $data['full_name'],
            'email' => strtolower((string) $data['email']),
            'password_hash' => $data['password_hash'],
            'role' => $data['role'] ?? 'user',
            'age' => $data['age'] ?? null,
            'sex' => $data['sex'] ?? null,
            'height' => $data['height'] ?? null,
            'weight' => $data['weight'] ?? null,
            'goal' => $data['goal'] ?? null,
            'activity_level' => $data['activity_level'] ?? null,
        ]);

        $id = (int) $this->db->lastInsertId();
        $user = $this->findById($id);

        return $user === null ? [] : $this->sanitize($user);
    }

    public function findById(int $id): ?array
    {
        $statement = $this->db->prepare('SELECT * FROM users WHERE id = :id LIMIT 1');
        $statement->execute(['id' => $id]);
        $user = $statement->fetch();

        return $user === false ? null : $user;
    }

    public function findPublicById(int $id): ?array
    {
        $user = $this->findById($id);
        return $user === null ? null : $this->sanitize($user);
    }

    public function findByEmail(string $email): ?array
    {
        $statement = $this->db->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
        $statement->execute(['email' => strtolower($email)]);
        $user = $statement->fetch();

        return $user === false ? null : $user;
    }

    public function updateProfile(int $id, array $input): ?array
    {
        $allowedFields = ['full_name', 'age', 'sex', 'height', 'weight', 'goal', 'activity_level'];
        $updates = [];
        $params = ['id' => $id];

        foreach ($allowedFields as $field) {
            if (!array_key_exists($field, $input)) {
                continue;
            }
            $updates[] = $field . ' = :' . $field;
            $params[$field] = $input[$field];
        }

        if ($updates === []) {
            return $this->findPublicById($id);
        }

        $sql = 'UPDATE users SET ' . implode(', ', $updates) . ', updated_at = CURRENT_TIMESTAMP WHERE id = :id';
        $statement = $this->db->prepare($sql);
        $statement->execute($params);

        return $this->findPublicById($id);
    }

    public function listUsers(int $page = 1, int $perPage = 20): array
    {
        $page = max(1, $page);
        $perPage = max(1, min(100, $perPage));
        $offset = ($page - 1) * $perPage;

        $statement = $this->db->prepare(
            'SELECT id, full_name, email, role, age, sex, height, weight, goal, activity_level, created_at, updated_at
             FROM users
             ORDER BY id DESC
             LIMIT :limit OFFSET :offset'
        );
        $statement->bindValue(':limit', $perPage, PDO::PARAM_INT);
        $statement->bindValue(':offset', $offset, PDO::PARAM_INT);
        $statement->execute();

        return [
            'items' => $statement->fetchAll(),
            'total' => $this->countUsers(),
            'page' => $page,
            'per_page' => $perPage,
        ];
    }

    public function countUsers(): int
    {
        $statement = $this->db->query('SELECT COUNT(*) AS total FROM users');
        $row = $statement->fetch();
        return (int) ($row['total'] ?? 0);
    }

    public function adminUpdate(int $id, array $input): ?array
    {
        $allowedFields = ['full_name', 'email', 'role', 'age', 'sex', 'height', 'weight', 'goal', 'activity_level'];
        $updates = [];
        $params = ['id' => $id];

        foreach ($allowedFields as $field) {
            if (!array_key_exists($field, $input)) {
                continue;
            }

            $updates[] = $field . ' = :' . $field;
            $params[$field] = $field === 'email'
                ? strtolower((string) $input[$field])
                : $input[$field];
        }

        if (isset($input['password']) && $input['password'] !== '') {
            $updates[] = 'password_hash = :password_hash';
            $params['password_hash'] = password_hash((string) $input['password'], PASSWORD_DEFAULT);
        }

        if ($updates === []) {
            return $this->findPublicById($id);
        }

        $sql = 'UPDATE users SET ' . implode(', ', $updates) . ', updated_at = CURRENT_TIMESTAMP WHERE id = :id';
        $statement = $this->db->prepare($sql);
        $statement->execute($params);

        return $this->findPublicById($id);
    }

    public function deleteById(int $id): bool
    {
        $statement = $this->db->prepare('DELETE FROM users WHERE id = :id');
        $statement->execute(['id' => $id]);

        return $statement->rowCount() > 0;
    }

    public function storePasswordResetToken(int $userId, string $tokenHash, string $expiresAt): void
    {
        $sql = <<<SQL
            INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
            VALUES (:user_id, :token_hash, :expires_at)
        SQL;

        $statement = $this->db->prepare($sql);
        $statement->execute([
            'user_id' => $userId,
            'token_hash' => $tokenHash,
            'expires_at' => $expiresAt,
        ]);
    }

    public function sanitize(array $user): array
    {
        unset($user['password_hash']);
        return $user;
    }
}

