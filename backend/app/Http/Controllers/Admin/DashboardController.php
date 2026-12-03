<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Property;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $byStatus = Property::query()
            ->select('status')
            ->selectRaw('COUNT(*) as count')
            ->groupBy('status')
            ->get();

        $byType = DB::table('properties')
            ->join('property_types', 'properties.type_id', '=', 'property_types.id')
            ->select('property_types.type_name as name')
            ->selectRaw('COUNT(properties.id) as count')
            ->groupBy('property_types.id', 'property_types.type_name')
            ->orderBy('property_types.type_name')
            ->get();

        $priceRanges = DB::table('properties')
            ->selectRaw("
                CASE
                    WHEN price < 2000000 THEN 'under_2m'
                    WHEN price < 5000000 THEN '2m_to_5m'
                    WHEN price < 10000000 THEN '5m_to_10m'
                    ELSE '10m_plus'
                END as price_range
            ")
            ->selectRaw('COUNT(*) as count')
            ->groupBy('price_range')
            ->orderByRaw('MIN(price)')
            ->get();

        return response()->json([
            'total' => Property::count(),
            'available' => (int) ($byStatus->firstWhere('status', 'Available')?->count ?? 0),
            'unavailable' => (int) ($byStatus->firstWhere('status', 'Unavailable')?->count ?? 0),
            'average_price' => (float) (Property::avg('price') ?? 0),
            'by_type' => $byType->map(fn ($row) => [
                'name' => $row->name,
                'count' => (int) $row->count,
            ]),
            'price_ranges' => $priceRanges->map(fn ($row) => [
                'range' => $row->price_range,
                'count' => (int) $row->count,
            ]),
        ]);
    }
}
