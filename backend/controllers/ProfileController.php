<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Helpers\Response;
use App\Helpers\Validator;
use App\Models\User;
use Throwable;

final class ProfileController
{
    public function __construct(private readonly User $users = new User())
    {
    }

    public function show(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);

        $user = $this->users->findPublicById($userId);
        if ($user === null) {
            Response::error('User not found.', 404);
        }

        Response::success($user, 'Profile retrieved.');
    }

    public function update(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);

        $input = Validator::only($request->all(), [
            'full_name',
            'age',
            'sex',
            'height',
            'weight',
            'goal',
            'activity_level',
        ]);

        if ($input === []) {
            Response::error('No updatable profile fields were provided.', 422);
        }

        $errors = Validator::validate($input, [
            'full_name' => 'min:2|max:150',
            'age' => 'integer|min:10|max:120',
            'sex' => 'in:male,female,other',
            'height' => 'numeric|min:50|max:300',
            'weight' => 'numeric|min:20|max:500',
            'goal' => 'max:120',
            'activity_level' => 'max:50',
        ]);
        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $updatedUser = $this->users->updateProfile($userId, $input);
            if ($updatedUser === null) {
                Response::error('User not found.', 404);
            }

            Response::success($updatedUser, 'Profile updated.');
        } catch (Throwable $exception) {
            Response::error('Unable to update profile.', 500);
        }
    }
}

