<?php

namespace Database\Seeders;

use App\Models\Location;
use App\Models\PropertyType;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class ProductionSeeder extends Seeder
{
    public function run(): void
    {
        $email = trim((string) env('ADMIN_EMAIL'));
        $password = (string) env('ADMIN_PASSWORD');

        if ($email === '' || $password === '') {
            throw new RuntimeException('Set ADMIN_EMAIL and ADMIN_PASSWORD before running ProductionSeeder.');
        }

        User::updateOrCreate(
            ['email' => $email],
            ['name' => 'Administrator', 'password' => $password, 'is_admin' => true]
        );

        foreach (['House and Lot', 'Townhouse', 'Condominium', 'Lot Only'] as $typeName) {
            PropertyType::firstOrCreate(['type_name' => $typeName]);
        }

        foreach (['Bacoor', 'Imus', 'Dasmariñas', 'General Trias', 'Carmona', 'Silang'] as $city) {
            Location::firstOrCreate(['city' => $city], ['province' => 'Cavite']);
        }
    }
}
