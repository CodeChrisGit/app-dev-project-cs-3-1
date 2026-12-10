<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyResource;
use App\Models\Location;
use App\Models\Property;
use App\Models\PropertyImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class PropertyController extends Controller
{
    // GET /api/admin/properties (all statuses)
    public function index(Request $request)
    {
        $query = Property::with(['location', 'type', 'primaryImage'])
            ->filter($request->only(['location_id', 'type_id', 'q', 'status']))
            ->latest();

        return PropertyResource::collection($query->paginate(15)->withQueryString());
    }

    // POST /api/admin/properties
    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $data = $this->resolveLocation($data);

        $property = Property::create([
            ...collect($data)->except(['images', 'video', 'remove_video'])->all(),
            'admin_id' => $request->user()->id,
        ]);

        $this->saveImages($property, $request);
        $this->saveVideo($property, $request);

        return (new PropertyResource($property->load(['location', 'type', 'images', 'primaryImage'])))
            ->response()->setStatusCode(201);
    }

    // GET /api/admin/properties/{property}
    public function show(Property $property)
    {
        return new PropertyResource($property->load(['location', 'type', 'images', 'primaryImage']));
    }

    // PUT /api/admin/properties/{property}
    public function update(Request $request, Property $property)
    {
        $rules = $this->rules(
            partial: true,
            includeLocation: $request->hasAny(['location_city', 'location_province', 'location_id']),
        );
        $rules['remove_images.*'][] = Rule::exists('property_images', 'id')
            ->where('property_id', $property->id);
        $data = $request->validate($rules);
        $data = $this->resolveLocation($data);

        $property->update(collect($data)->except([
            'images',
            'video',
            'remove_video',
            'remove_images',
        ])->all());

        $this->removeImages($property, $data['remove_images'] ?? []);
        $this->saveImages($property, $request);
        $this->saveVideo($property, $request);

        return new PropertyResource($property->load(['location', 'type', 'images', 'primaryImage']));
    }

    // DELETE /api/admin/properties/{property}
    public function destroy(Property $property)
    {
        foreach ($property->images as $image) {
            Storage::disk('public')->delete($image->image_path);
        }

        if ($property->video_path) {
            Storage::disk('public')->delete($property->video_path);
        }

        $property->delete();

        return response()->noContent();
    }

    private function rules(bool $partial = false, bool $includeLocation = true): array
    {
        $req = $partial ? 'sometimes' : 'required';

        $rules = [
            'title' => [$req, 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'price' => [$req, 'numeric', 'min:0'],
            'type_id' => [$req, 'exists:property_types,id'],
            'bedrooms' => [$req, 'integer', 'min:0', 'max:20'],
            'bathrooms' => [$req, 'integer', 'min:0', 'max:20'],
            'floor_area' => [$req, 'numeric', 'min:1'],
            'status' => ['sometimes', 'in:Available,Unavailable'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'images' => ['sometimes', 'array', 'max:8'],
            'images.*' => ['image', 'max:1024'],
            'video' => ['sometimes', 'file', 'mimes:mp4,webm,mov', 'max:51200'],
            'remove_video' => ['sometimes', 'boolean'],
        ];

        if ($partial) {
            $rules['remove_images'] = ['sometimes', 'array', 'max:8'];
            $rules['remove_images.*'] = ['integer', 'distinct'];
        }

        if ($includeLocation) {
            $rules['location_id'] = [
                'nullable',
                'required_without_all:location_city,location_province',
                'exists:locations,id',
            ];
            $rules['location_city'] = ['required_without:location_id', 'string', 'max:100'];
            $rules['location_province'] = ['required_without:location_id', 'string', 'max:100'];
        } else {
            $rules['location_id'] = ['sometimes', 'nullable', 'exists:locations,id'];
        }

        return $rules;
    }

    private function resolveLocation(array $data): array
    {
        if (
            empty($data['location_id']) &&
            ! empty($data['location_city']) &&
            ! empty($data['location_province'])
        ) {
            $location = Location::firstOrCreate([
                'city' => trim($data['location_city']),
                'province' => trim($data['location_province']),
            ]);
            $data['location_id'] = $location->id;
        }

        unset($data['location_city'], $data['location_province']);

        return $data;
    }

    private function removeImages(Property $property, array $imageIds): void
    {
        if ($imageIds === []) {
            return;
        }

        $images = $property->images()->whereIn('id', $imageIds)->get();
        $primaryRemoved = $images->contains(
            fn (PropertyImage $image): bool => $image->is_primary,
        );

        foreach ($images as $image) {
            Storage::disk('public')->delete($image->image_path);
            $image->delete();
        }

        if ($primaryRemoved) {
            $property->images()->orderBy('id')->first()?->update(['is_primary' => true]);
        }
    }

    private function saveImages(Property $property, Request $request): void
    {
        if (! $request->hasFile('images')) {
            return;
        }

        $hasPrimary = $property->images()->where('is_primary', true)->exists();

        foreach ($request->file('images') as $i => $file) {
            $property->images()->create([
                'image_path' => $file->store('properties', 'public'),
                'is_primary' => ! $hasPrimary && $i === 0,
            ]);
        }
    }

    private function saveVideo(Property $property, Request $request): void
    {
        if ($request->hasFile('video')) {
            $previousPath = $property->video_path;
            $property->video_path = $request->file('video')->store('properties/videos', 'public');
            $property->save();

            if ($previousPath) {
                Storage::disk('public')->delete($previousPath);
            }

            return;
        }

        if ($request->boolean('remove_video') && $property->video_path) {
            Storage::disk('public')->delete($property->video_path);
            $property->video_path = null;
            $property->save();
        }
    }
}
