<?php

declare(strict_types=1);

spl_autoload_register(static function (string $class): void {
    $prefix = 'App\\';
    if (strncmp($class, $prefix, strlen($prefix)) !== 0) {
        return;
    }

    $baseDir = dirname(__DIR__) . DIRECTORY_SEPARATOR;
    $relativeClass = substr($class, strlen($prefix));
    $parts = explode('\\', $relativeClass);
    if ($parts !== []) {
        $parts[0] = strtolower($parts[0]);
    }

    $filePath = $baseDir . implode(DIRECTORY_SEPARATOR, $parts) . '.php';
    if (is_file($filePath)) {
        require $filePath;
    }
});

use App\Core\Env;
use App\Core\Request;
use App\Core\Router;
use App\Helpers\Response;

Env::load(dirname(__DIR__) . '/.env');
$appConfig = require dirname(__DIR__) . '/config/app.php';

date_default_timezone_set((string) $appConfig['timezone']);

if ((bool) $appConfig['debug']) {
    ini_set('display_errors', '1');
    error_reporting(E_ALL);
} else {
    ini_set('display_errors', '0');
}

$allowedOrigin = (string) $appConfig['cors_origin'];
header('Access-Control-Allow-Origin: ' . $allowedOrigin);
header('Access-Control-Allow-Headers: Authorization, Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Vary: Origin');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    $router = new Router();
    $registerRoutes = require dirname(__DIR__) . '/routes/api.php';
    $registerRoutes($router);
    $router->dispatch(Request::capture());
} catch (Throwable $exception) {
    $message = (bool) $appConfig['debug']
        ? 'Internal error: ' . $exception->getMessage()
        : 'Internal server error.';

    Response::error($message, 500);
}

