<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Helpers\Response;
use App\Helpers\Validator;
use App\Models\WeightEntry;
use Throwable;

final class TrackingController
{
    public function __construct(private readonly WeightEntry $weightEntries = new WeightEntry())
    {
    }

    public function addWeight(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);
        $input = Validator::only($request->all(), ['weight', 'entry_date', 'notes']);

        $errors = Validator::validate($input, [
            'weight' => 'required|numeric|min:20|max:500',
            'entry_date' => 'max:10',
            'notes' => 'max:255',
        ]);

        if ($errors !== []) {
            Response::error('Validation failed.', 422, $errors);
        }

        try {
            $entry = $this->weightEntries->create(
                $userId,
                (float) $input['weight'],
                $input['entry_date'] ?? null,
                $input['notes'] ?? null
            );

            Response::success($entry, 'Weight entry created.', 201);
        } catch (Throwable $exception) {
            Response::error('Unable to create weight entry.', 500);
        }
    }

    public function listWeight(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);
        $limit = (int) $request->query('limit', 180);

        try {
            $entries = $this->weightEntries->listByUser($userId, $limit);
            Response::success($entries, 'Weight entries retrieved.', 200, ['count' => count($entries)]);
        } catch (Throwable $exception) {
            Response::error('Unable to fetch weight entries.', 500);
        }
    }

    public function statistics(Request $request): void
    {
        $auth = $request->getAttribute('auth', []);
        $userId = (int) ($auth['sub'] ?? 0);

        try {
            $statistics = $this->weightEntries->statistics($userId);
            Response::success($statistics, 'Weight statistics retrieved.');
        } catch (Throwable $exception) {
            Response::error('Unable to fetch tracking statistics.', 500);
        }
    }
}

