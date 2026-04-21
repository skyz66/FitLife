<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use RuntimeException;

final class AuthService
{
    public function __construct(
        private readonly User $users = new User(),
        private readonly JwtService $jwt = new JwtService()
    ) {
    }

    public function register(array $input): array
    {
        $existingUser = $this->users->findByEmail((string) $input['email']);
        if ($existingUser !== null) {
            throw new RuntimeException('Email already in use.');
        }

        $createdUser = $this->users->create([
            'full_name' => (string) $input['full_name'],
            'email' => strtolower((string) $input['email']),
            'password_hash' => password_hash((string) $input['password'], PASSWORD_DEFAULT),
            'role' => 'user',
            'age' => $input['age'] ?? null,
            'sex' => $input['sex'] ?? null,
            'height' => $input['height'] ?? null,
            'weight' => $input['weight'] ?? null,
            'goal' => $input['goal'] ?? null,
            'activity_level' => $input['activity_level'] ?? null,
        ]);

        return [
            'token' => $this->jwt->issueToken($createdUser),
            'user' => $createdUser,
        ];
    }

    public function login(string $email, string $password): array
    {
        $user = $this->users->findByEmail(strtolower($email));
        if ($user === null || !password_verify($password, (string) $user['password_hash'])) {
            throw new RuntimeException('Invalid credentials.');
        }

        $safeUser = $this->users->sanitize($user);

        return [
            'token' => $this->jwt->issueToken($safeUser),
            'user' => $safeUser,
        ];
    }

    public function forgotPassword(string $email): array
    {
        $user = $this->users->findByEmail(strtolower($email));
        if ($user !== null) {
            $resetToken = bin2hex(random_bytes(32));
            $tokenHash = hash('sha256', $resetToken);
            $expiresAt = date('Y-m-d H:i:s', time() + 3600);
            $this->users->storePasswordResetToken((int) $user['id'], $tokenHash, $expiresAt);
        }

        return [
            'status' => 'accepted',
        ];
    }
}

