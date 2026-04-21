<?php

declare(strict_types=1);

namespace App\Helpers;

final class Validator
{
    public static function validate(array $data, array $rules): array
    {
        $errors = [];

        foreach ($rules as $field => $ruleString) {
            $fieldRules = explode('|', $ruleString);
            $value = $data[$field] ?? null;

            foreach ($fieldRules as $rule) {
                [$ruleName, $ruleParam] = array_pad(explode(':', $rule, 2), 2, null);

                if ($ruleName === 'required') {
                    if ($value === null || $value === '') {
                        $errors[$field][] = 'This field is required.';
                        break;
                    }
                    continue;
                }

                if ($value === null || $value === '') {
                    continue;
                }

                if ($ruleName === 'email' && !filter_var((string) $value, FILTER_VALIDATE_EMAIL)) {
                    $errors[$field][] = 'Invalid email format.';
                }

                if ($ruleName === 'min') {
                    $min = (int) $ruleParam;
                    if (is_numeric($value)) {
                        if ((float) $value < $min) {
                            $errors[$field][] = 'Must be at least ' . $min . '.';
                        }
                    } elseif (mb_strlen((string) $value) < $min) {
                        $errors[$field][] = 'Must contain at least ' . $min . ' characters.';
                    }
                }

                if ($ruleName === 'max') {
                    $max = (int) $ruleParam;
                    if (is_numeric($value)) {
                        if ((float) $value > $max) {
                            $errors[$field][] = 'Must be less than or equal to ' . $max . '.';
                        }
                    } elseif (mb_strlen((string) $value) > $max) {
                        $errors[$field][] = 'Must contain no more than ' . $max . ' characters.';
                    }
                }

                if ($ruleName === 'integer' && filter_var($value, FILTER_VALIDATE_INT) === false) {
                    $errors[$field][] = 'Must be an integer.';
                }

                if ($ruleName === 'numeric' && !is_numeric($value)) {
                    $errors[$field][] = 'Must be numeric.';
                }

                if ($ruleName === 'in' && $ruleParam !== null) {
                    $allowed = array_map('trim', explode(',', $ruleParam));
                    if (!in_array((string) $value, $allowed, true)) {
                        $errors[$field][] = 'Invalid value.';
                    }
                }
            }
        }

        return $errors;
    }

    public static function only(array $data, array $allowedKeys): array
    {
        return array_intersect_key($data, array_flip($allowedKeys));
    }
}

