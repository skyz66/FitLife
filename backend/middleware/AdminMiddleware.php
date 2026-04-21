<?php

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Request;
use App\Helpers\Response;

final class AdminMiddleware
{
    public function handle(Request $request): bool
    {
        $auth = $request->getAttribute('auth', []);
        if (($auth['role'] ?? null) !== 'admin') {
            Response::error('Forbidden: admin role required.', 403);
        }

        return true;
    }
}

