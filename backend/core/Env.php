<?php

declare(strict_types=1);

namespace App\Core;

final class Env
{
    public static function load(string $path): void
    {
        if (!is_file($path)) {
            return;
        }

        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            return;
        }

        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }

            [$name, $value] = array_pad(explode('=', $line, 2), 2, '');
            $name = trim($name);
            $value = trim($value);

            if ($name === '') {
                continue;
            }

            $isWrapped = (
                (str_starts_with($value, '"') && str_ends_with($value, '"')) ||
                (str_starts_with($value, '\'') && str_ends_with($value, '\''))
            );

            if ($isWrapped) {
                $value = substr($value, 1, -1);
            }

            $existing = getenv($name);
            $hasExisting = $existing !== false && $existing !== '';
            $hasDotEnvValue = $value !== '';

            // Keep an existing non-empty runtime secret when .env intentionally leaves it blank.
            if ($hasExisting && !$hasDotEnvValue) {
                $_ENV[$name] = $existing;
                $_SERVER[$name] = $existing;
                continue;
            }

            putenv($name . '=' . $value);
            $_ENV[$name] = $value;
            $_SERVER[$name] = $value;
        }
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        $value = $_ENV[$key] ?? $_SERVER[$key] ?? getenv($key);

        if ($value === false || $value === null || $value === '') {
            return $default;
        }

        return $value;
    }
}
