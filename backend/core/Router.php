<?php

declare(strict_types=1);

namespace App\Core;

use App\Helpers\Response;
use RuntimeException;

final class Router
{
    private array $routes = [];

    public function get(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('GET', $path, $handler, $middleware);
    }

    public function post(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('POST', $path, $handler, $middleware);
    }

    public function put(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('PUT', $path, $handler, $middleware);
    }

    public function patch(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('PATCH', $path, $handler, $middleware);
    }

    public function delete(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('DELETE', $path, $handler, $middleware);
    }

    public function add(string $method, string $path, callable|array $handler, array $middleware = []): void
    {
        $normalizedPath = $this->normalizePath($path);
        [$regex, $paramNames] = $this->compilePathPattern($normalizedPath);

        $this->routes[] = [
            'method' => strtoupper($method),
            'path' => $normalizedPath,
            'regex' => $regex,
            'param_names' => $paramNames,
            'handler' => $handler,
            'middleware' => $middleware,
        ];
    }

    public function dispatch(Request $request): void
    {
        foreach ($this->routes as $route) {
            if ($route['method'] !== $request->method()) {
                continue;
            }

            if (!preg_match($route['regex'], $request->path(), $matches)) {
                continue;
            }

            $params = [];
            foreach ($route['param_names'] as $paramName) {
                $params[$paramName] = $matches[$paramName] ?? null;
            }
            $request->setRouteParams($params);

            if (!$this->runMiddleware($route['middleware'], $request)) {
                return;
            }

            $this->runHandler($route['handler'], $request);
            return;
        }

        Response::error('Route not found.', 404);
    }

    private function runMiddleware(array $middlewareStack, Request $request): bool
    {
        foreach ($middlewareStack as $middleware) {
            $result = true;

            if (is_string($middleware) && class_exists($middleware)) {
                $instance = new $middleware();
                if (!method_exists($instance, 'handle')) {
                    throw new RuntimeException('Middleware handle() method missing: ' . $middleware);
                }
                $result = (bool) $instance->handle($request);
            } elseif (is_callable($middleware)) {
                $result = (bool) $middleware($request);
            } else {
                throw new RuntimeException('Invalid middleware declaration.');
            }

            if ($result === false) {
                return false;
            }
        }

        return true;
    }

    private function runHandler(callable|array $handler, Request $request): void
    {
        if (is_array($handler) && is_string($handler[0])) {
            $controller = new $handler[0]();
            $result = $controller->{$handler[1]}($request);
        } else {
            $result = $handler($request);
        }

        if (is_array($result)) {
            Response::success($result);
        }
    }

    private function compilePathPattern(string $path): array
    {
        $paramNames = [];

        $pattern = preg_replace_callback(
            '/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/',
            static function (array $matches) use (&$paramNames): string {
                $paramNames[] = $matches[1];
                return '(?P<' . $matches[1] . '>[^/]+)';
            },
            $path
        );

        return ['#^' . $pattern . '$#', $paramNames];
    }

    private function normalizePath(string $path): string
    {
        $normalized = '/' . ltrim($path, '/');
        return rtrim($normalized, '/') ?: '/';
    }
}

