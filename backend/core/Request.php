<?php

declare(strict_types=1);

namespace App\Core;

final class Request
{
    private string $method;
    private string $path;
    private array $queryParams = [];
    private array $body = [];
    private array $headers = [];
    private array $attributes = [];
    private array $routeParams = [];

    private function __construct()
    {
    }

    public static function capture(): self
    {
        $instance = new self();
        $instance->method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        $instance->path = self::normalizePath((string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH));
        $instance->queryParams = $_GET ?? [];
        $instance->headers = self::parseHeaders();
        $instance->body = self::parseBody($instance->headers);

        return $instance;
    }

    public function method(): string
    {
        return $this->method;
    }

    public function path(): string
    {
        return $this->path;
    }

    public function query(string $key, mixed $default = null): mixed
    {
        return $this->queryParams[$key] ?? $default;
    }

    public function input(?string $key = null, mixed $default = null): mixed
    {
        if ($key === null) {
            return $this->body;
        }

        return $this->body[$key] ?? $default;
    }

    public function all(): array
    {
        return array_merge($this->queryParams, $this->body);
    }

    public function header(string $name, mixed $default = null): mixed
    {
        return $this->headers[strtolower($name)] ?? $default;
    }

    public function bearerToken(): ?string
    {
        $authorization = (string) $this->header('authorization', '');
        if ($authorization === '' || !str_starts_with(strtolower($authorization), 'bearer ')) {
            return null;
        }

        $token = trim(substr($authorization, 7));
        return $token === '' ? null : $token;
    }

    public function setAttribute(string $key, mixed $value): void
    {
        $this->attributes[$key] = $value;
    }

    public function getAttribute(string $key, mixed $default = null): mixed
    {
        return $this->attributes[$key] ?? $default;
    }

    public function setRouteParams(array $params): void
    {
        $this->routeParams = $params;
    }

    public function routeParam(string $key, mixed $default = null): mixed
    {
        return $this->routeParams[$key] ?? $default;
    }

    private static function normalizePath(string $path): string
    {
        $normalized = '/' . ltrim($path, '/');
        if ($normalized === '/index.php') {
            return '/';
        }

        if (str_starts_with($normalized, '/index.php/')) {
            $normalized = substr($normalized, strlen('/index.php'));
        }

        return rtrim($normalized, '/') ?: '/';
    }

    private static function parseHeaders(): array
    {
        $headers = [];

        if (function_exists('getallheaders')) {
            foreach (getallheaders() as $key => $value) {
                $headers[strtolower((string) $key)] = $value;
            }

            return $headers;
        }

        foreach ($_SERVER as $key => $value) {
            if (!str_starts_with($key, 'HTTP_')) {
                continue;
            }

            $headerName = strtolower(str_replace('_', '-', substr($key, 5)));
            $headers[$headerName] = $value;
        }

        if (isset($_SERVER['CONTENT_TYPE'])) {
            $headers['content-type'] = $_SERVER['CONTENT_TYPE'];
        }

        if (isset($_SERVER['CONTENT_LENGTH'])) {
            $headers['content-length'] = $_SERVER['CONTENT_LENGTH'];
        }

        return $headers;
    }

    private static function parseBody(array $headers): array
    {
        $rawInput = file_get_contents('php://input');
        $rawInput = $rawInput === false ? '' : $rawInput;
        $contentType = strtolower((string) ($headers['content-type'] ?? ''));
        $trimmedInput = trim($rawInput);

        // Some clients send JSON with missing/incorrect Content-Type. Detect JSON payload shape.
        $looksLikeJson = $trimmedInput !== '' && (
            str_starts_with($trimmedInput, '{') || str_starts_with($trimmedInput, '[')
        );

        if (str_contains($contentType, 'application/json') || $looksLikeJson) {
            $decoded = json_decode($rawInput, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }

        if (str_contains($contentType, 'application/x-www-form-urlencoded')) {
            $parsed = [];
            parse_str($rawInput, $parsed);
            return $parsed;
        }

        if (!empty($_POST)) {
            return $_POST;
        }

        return $_POST ?? [];
    }
}
