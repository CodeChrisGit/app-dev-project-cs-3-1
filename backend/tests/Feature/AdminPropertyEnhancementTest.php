<?php

namespace Tests\Feature;

use App\Models\Location;
use App\Models\Property;
use App\Models\PropertyImage;
use App\Models\PropertyType;
use App\Models\User;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminPropertyEnhancementTest extends TestCase
{
    use LazilyRefreshDatabase;

    public function test_admin_can_create_a_property_with_a_new_location(): void
    {
        $admin = User::factory()->admin()->create();
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $payload = [
            ...$this->propertyAttributes($type),
            'location_city' => 'Bacoor',
            'location_province' => 'Cavite',
        ];

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/properties', $payload)
            ->assertCreated()
            ->assertJsonPath('data.location.city', 'Bacoor')
            ->assertJsonPath('data.location.province', 'Cavite');

        $locationId = $response->json('data.location.id');
        $this->assertDatabaseCount('locations', 1);
        $this->assertDatabaseHas('properties', [
            'location_id' => $locationId,
            'contact_phone' => null,
            'contact_email' => null,
        ]);
    }

    public function test_admin_reuses_a_matching_location(): void
    {
        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/properties', [
                ...$this->propertyAttributes($type),
                'location_city' => 'Bacoor',
                'location_province' => 'Cavite',
            ])
            ->assertCreated()
            ->assertJsonPath('data.location.id', $location->id);

        $this->assertDatabaseCount('locations', 1);
    }

    public function test_admin_can_create_a_property_with_an_existing_location_id(): void
    {
        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/properties', [
                ...$this->propertyAttributes($type),
                'location_id' => $location->id,
            ])
            ->assertCreated()
            ->assertJsonPath('data.location.id', $location->id);

        $this->assertDatabaseCount('locations', 1);
    }

    public function test_admin_can_update_location_and_contact_details(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $property = $this->createProperty($admin, $location, $type);

        $this->actingAs($admin, 'sanctum')
            ->post("/api/admin/properties/{$property->id}", [
                '_method' => 'PUT',
                'location_city' => 'Imus',
                'location_province' => 'Cavite',
                'contact_phone' => '+63 912 345 6789',
                'contact_email' => 'agent@example.test',
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.location.city', 'Imus')
            ->assertJsonPath('data.contact_phone', '+63 912 345 6789')
            ->assertJsonPath('data.contact_email', 'agent@example.test');

        $this->assertDatabaseHas('properties', [
            'id' => $property->id,
            'contact_phone' => '+63 912 345 6789',
            'contact_email' => 'agent@example.test',
        ]);
        $this->assertDatabaseCount('locations', 2);
    }

    public function test_admin_can_upload_a_property_video(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $property = $this->createProperty($admin, $location, $type);
        $property->video_path = 'properties/videos/old-tour.mp4';
        $property->save();
        Storage::disk('public')->put($property->video_path, 'old video data');

        $response = $this->actingAs($admin, 'sanctum')
            ->post("/api/admin/properties/{$property->id}", [
                '_method' => 'PUT',
                'video' => UploadedFile::fake()->create('tour.mp4', 100, 'video/mp4'),
            ], ['Accept' => 'application/json'])
            ->assertOk();

        $this->assertIsString($response->json('data.video'));
        $property->refresh();
        $this->assertNotNull($property->video_path);
        Storage::disk('public')->assertExists($property->video_path);
        Storage::disk('public')->assertMissing('properties/videos/old-tour.mp4');
    }

    public function test_admin_cannot_upload_an_oversized_property_video(): void
    {
        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $property = $this->createProperty($admin, $location, $type);

        $this->actingAs($admin, 'sanctum')
            ->post("/api/admin/properties/{$property->id}", [
                '_method' => 'PUT',
                'video' => UploadedFile::fake()->create('tour.mp4', 10241, 'video/mp4'),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('video');
    }

    public function test_admin_cannot_upload_an_oversized_property_image(): void
    {
        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $property = $this->createProperty($admin, $location, $type);

        $this->actingAs($admin, 'sanctum')
            ->post("/api/admin/properties/{$property->id}", [
                '_method' => 'PUT',
                'images' => [UploadedFile::fake()->image('large.jpg', 1200, 1200)->size(1025)],
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('images.0');
    }

    public function test_admin_can_remove_a_property_video(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $property = $this->createProperty($admin, $location, $type);
        $property->video_path = 'properties/videos/tour.mp4';
        $property->save();
        Storage::disk('public')->put($property->video_path, 'video data');

        $this->actingAs($admin, 'sanctum')->post("/api/admin/properties/{$property->id}", [
            '_method' => 'PUT',
            'remove_video' => '1',
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.video', null);

        $this->assertNull($property->refresh()->video_path);
        Storage::disk('public')->assertMissing('properties/videos/tour.mp4');
    }

    public function test_admin_can_remove_a_property_photo_and_keep_a_primary_photo(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $property = $this->createProperty($admin, $location, $type);
        $primary = PropertyImage::create([
            'property_id' => $property->id,
            'image_path' => 'properties/primary.jpg',
            'is_primary' => true,
        ]);
        $remaining = PropertyImage::create([
            'property_id' => $property->id,
            'image_path' => 'properties/remaining.jpg',
            'is_primary' => false,
        ]);
        Storage::disk('public')->put($primary->image_path, 'primary image');
        Storage::disk('public')->put($remaining->image_path, 'remaining image');

        $this->actingAs($admin, 'sanctum')
            ->post("/api/admin/properties/{$property->id}", [
                '_method' => 'PUT',
                'remove_images' => [$primary->id],
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonCount(1, 'data.images')
            ->assertJsonPath('data.images.0.id', $remaining->id)
            ->assertJsonPath('data.images.0.is_primary', true);

        $this->assertDatabaseMissing('property_images', ['id' => $primary->id]);
        Storage::disk('public')->assertMissing($primary->image_path);
        Storage::disk('public')->assertExists($remaining->image_path);
    }

    public function test_admin_cannot_remove_a_photo_from_another_property(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $property = $this->createProperty($admin, $location, $type);
        $otherProperty = $this->createProperty($admin, $location, $type, ['title' => 'Other home']);
        $otherImage = PropertyImage::create([
            'property_id' => $otherProperty->id,
            'image_path' => 'properties/other.jpg',
            'is_primary' => true,
        ]);
        Storage::disk('public')->put($otherImage->image_path, 'other image');

        $this->actingAs($admin, 'sanctum')
            ->post("/api/admin/properties/{$property->id}", [
                '_method' => 'PUT',
                'remove_images' => [$otherImage->id],
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('remove_images.0');

        $this->assertDatabaseHas('property_images', ['id' => $otherImage->id]);
        Storage::disk('public')->assertExists($otherImage->image_path);
    }

    public function test_admin_cannot_upload_a_non_video_file_as_a_property_video(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $type = PropertyType::create(['type_name' => 'House and Lot']);
        $property = $this->createProperty($admin, $location, $type);

        $this->actingAs($admin, 'sanctum')
            ->post("/api/admin/properties/{$property->id}", [
                '_method' => 'PUT',
                'video' => UploadedFile::fake()->create('not-a-video.txt', 1, 'text/plain'),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('video');

        $this->assertNull($property->refresh()->video_path);
    }

    public function test_admin_dashboard_returns_property_aggregates(): void
    {
        $admin = User::factory()->admin()->create();
        $location = Location::create(['city' => 'Bacoor', 'province' => 'Cavite']);
        $house = PropertyType::create(['type_name' => 'House and Lot']);
        $condo = PropertyType::create(['type_name' => 'Condominium']);

        $this->createProperty($admin, $location, $house, ['price' => 1_500_000]);
        $this->createProperty($admin, $location, $condo, [
            'price' => 8_000_000,
            'status' => 'Unavailable',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('total', 2)
            ->assertJsonPath('available', 1)
            ->assertJsonPath('unavailable', 1)
            ->assertJsonPath('by_type.0.name', 'Condominium')
            ->assertJsonPath('price_ranges.0.range', 'under_2m')
            ->assertJsonPath('price_ranges.1.range', '5m_to_10m');
    }

    public function test_admin_dashboard_requires_authentication(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    }

    public function test_non_admin_cannot_view_the_admin_dashboard(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson('/api/admin/dashboard')
            ->assertForbidden();
    }

    public function test_invalid_contact_email_does_not_create_a_location(): void
    {
        $admin = User::factory()->admin()->create();
        $type = PropertyType::create(['type_name' => 'House and Lot']);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/properties', [
                ...$this->propertyAttributes($type),
                'location_city' => 'Bacoor',
                'location_province' => 'Cavite',
                'contact_email' => 'not-an-email',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('contact_email');

        $this->assertDatabaseCount('locations', 0);
        $this->assertDatabaseCount('properties', 0);
    }

    private function propertyAttributes(PropertyType $type): array
    {
        return [
            'title' => 'Sample home',
            'description' => 'A sample property description.',
            'price' => 1_500_000,
            'type_id' => $type->id,
            'bedrooms' => 3,
            'bathrooms' => 2,
            'floor_area' => 90,
        ];
    }

    private function createProperty(
        User $admin,
        Location $location,
        PropertyType $type,
        array $overrides = [],
    ): Property {
        return Property::create(array_replace([
            ...$this->propertyAttributes($type),
            'location_id' => $location->id,
            'status' => 'Available',
            'admin_id' => $admin->id,
        ], $overrides));
    }
}
