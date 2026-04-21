<?php

declare(strict_types=1);

use App\Core\Env;

return [
    'name' => Env::get('APP_NAME', 'FitLife API'),
    'env' => Env::get('APP_ENV', 'production'),
    'debug' => filter_var((string) Env::get('APP_DEBUG', 'false'), FILTER_VALIDATE_BOOL),
    'url' => Env::get('APP_URL', 'http://localhost:8000'),
    'timezone' => Env::get('APP_TIMEZONE', 'UTC'),
    'cors_origin' => Env::get('APP_CORS_ORIGIN', '*'),
    'jwt_secret' => Env::get('JWT_SECRET', 'please-change-me'),
    'jwt_ttl_minutes' => (int) Env::get('JWT_TTL_MINUTES', 120),
    'openai_api_key' => Env::get('OPENAI_API_KEY', ''),
    'openai_model' => Env::get('OPENAI_MODEL', 'gpt-4.1'),
    'openai_timeout_seconds' => (int) Env::get('OPENAI_TIMEOUT_SECONDS', 45),
    'openai_ssl_verify' => filter_var((string) Env::get('OPENAI_SSL_VERIFY', 'true'), FILTER_VALIDATE_BOOL),
    'openai_ca_bundle_path' => Env::get('OPENAI_CA_BUNDLE_PATH', ''),
];
