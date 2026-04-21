<?php

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Request;
use App\Helpers\Response;
use App\Services\JwtService;

final class AuthMiddleware
{
    public function __construct(private readonly JwtService $jwt = new JwtService())
    {
    }

    public function handle(Request $request): bool
    {
        $token = $request->bearerToken();
        if ($token === null) {
            Response::error('Unauthorized: bearer token is required.', 401);
        }

        $payload = $this->jwt->decode($token);
        if ($payload === null) {
            Response::error('Unauthorized: token is invalid or expired.', 401);
        }

        $request->setAttribute('auth', $payload);
        return true;
    }
}

