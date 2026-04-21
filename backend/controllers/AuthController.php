<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Helpers\Response;
use App\Helpers\Validator;
use App\Services\AuthService;
use RuntimeException;
use Throwable;

final class AuthController
{
    public function __construct(private readonly AuthService $authService = new AuthService())
    {
    }

    public function register(Request $request): void
    {
        $input = $request->all();
        $errors = Validator::validate($input, [
            'full_name' => 'required|min:2|max:150',
            'email' => 'required|email|max:191',
            'password' => 'required|min:8|max:255',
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
            $result = $this->authService->register($input);
            Response::success($result, 'Registration successful.', 201);
        } catch (RuntimeException $exception) {
            $status = $exception->getMessage() === 'Email already in use.' ? 409 : 400;
            Response::error($exception->getMessage(), $status);
        } catch (Throwable $exception) {
            Response::error('Unable to register user.', 500);
        }
    }

    public function login(Request $request): void
    {
        $input = $request->all();
        $errors = Validator::validate($input, [
            'email' => 'required|email|max:191',
            'password' => 'required|min:8|max:255',
        ]);

        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $result = $this->authService->login((string) $input['email'], (string) $input['password']);
            Response::success($result, 'Login successful.');
        } catch (RuntimeException $exception) {
            Response::error($exception->getMessage(), 401);
        } catch (Throwable $exception) {
            Response::error('Unable to login.', 500);
        }
    }

    public function forgotPassword(Request $request): void
    {
        $input = $request->all();
        $errors = Validator::validate($input, [
            'email' => 'required|email|max:191',
        ]);

        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $result = $this->authService->forgotPassword((string) $input['email']);
            Response::success(
                $result,
                'If the account exists, password reset instructions were generated.'
            );
        } catch (Throwable $exception) {
            Response::error('Unable to process forgot-password request.', 500);
        }
    }
}

