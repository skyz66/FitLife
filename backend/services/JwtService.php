<?php

declare(strict_types=1);

namespace App\Services;

final class JwtService
{
    private string $secret;
    private int $ttlMinutes;

    public function __construct()
    {
        $appConfig = require dirname(__DIR__) . '/config/app.php';
        $this->secret = (string) $appConfig['jwt_secret'];
        $this->ttlMinutes = (int) $appConfig['jwt_ttl_minutes'];
    }

    public function issueToken(array $user): string
    {
        $now = time();
        $payload = [
            'sub' => (int) $user['id'],
            'email' => (string) $user['email'],
            'role' => (string) $user['role'],
            'iat' => $now,
            'exp' => $now + ($this->ttlMinutes * 60),
        ];

        return $this->encode($payload);
    }

    public function encode(array $payload): string
    {
        $header = ['alg' => 'HS256', 'typ' => 'JWT'];

        $headerPart = $this->base64UrlEncode((string) json_encode($header));
        $payloadPart = $this->base64UrlEncode((string) json_encode($payload));
        $signature = hash_hmac('sha256', $headerPart . '.' . $payloadPart, $this->secret, true);
        $signaturePart = $this->base64UrlEncode($signature);

        return $headerPart . '.' . $payloadPart . '.' . $signaturePart;
    }

    public function decode(string $token): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }

        [$headerPart, $payloadPart, $signaturePart] = $parts;

        $expectedSignature = $this->base64UrlEncode(
            hash_hmac('sha256', $headerPart . '.' . $payloadPart, $this->secret, true)
        );

        if (!hash_equals($expectedSignature, $signaturePart)) {
            return null;
        }

        $payloadJson = $this->base64UrlDecode($payloadPart);
        $payload = json_decode($payloadJson, true);
        if (!is_array($payload)) {
            return null;
        }

        $now = time();
        if (isset($payload['nbf']) && (int) $payload['nbf'] > $now) {
            return null;
        }

        if (!isset($payload['exp']) || (int) $payload['exp'] < $now) {
            return null;
        }

        return $payload;
    }

    private function base64UrlEncode(string $value): string
    {
        return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
    }

    private function base64UrlDecode(string $value): string
    {
        $padded = str_pad($value, strlen($value) + (4 - strlen($value) % 4) % 4, '=', STR_PAD_RIGHT);
        return (string) base64_decode(strtr($padded, '-_', '+/'));
    }
}

