'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getLocations, getTypes, Location, Property, PropertyType } from '@/lib/api';
import { adminFetch, errorMessage } from '@/lib/admin';

const MAX_IMAGE_SIZE = 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

export default function PropertyForm({ initial }: { initial?: Property }) {
  const router = useRouter();
  const [locations, setLocations] = useState<Location[]>([]);
  const [types, setTypes] = useState<PropertyType[]>([]);
  const [addingLocation, setAddingLocation] = useState(false);
  const [selectedLocationId, setSelectedLocationId] = useState(
    initial?.location?.id ? String(initial.location.id) : '',
  );
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([getLocations(), getTypes()])
      .then(([l, t]) => {
        setLocations(l);
        setTypes(t);
      })
      .catch(() => setError('Could not load locations and property types. Is the Laravel API running?'));
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const data = new FormData(e.currentTarget);
    // Laravel needs a spoofed PUT for multipart updates
    if (initial) data.append('_method', 'PUT');
    selectedImages.forEach((image) => data.append('images[]', image));
    if (selectedVideo) data.append('video', selectedVideo);

    try {
      const res = await adminFetch(initial ? `/admin/properties/${initial.id}` : '/admin/properties', {
        method: 'POST',
        body: data,
      });
      if (!res.ok) {
        setError(await errorMessage(res));
        return;
      }
      router.push('/admin');
    } catch {
      setError('Could not save the listing. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      {error && <p className="alert" role="alert">{error}</p>}

      <label className="field field-wide">
        <span>Title</span>
        <input name="title" required maxLength={150} defaultValue={initial?.title} />
      </label>

      <label className="field field-wide">
        <span>Description</span>
        <textarea name="description" rows={4} defaultValue={initial?.description ?? ''} />
      </label>

      <label className="field">
        <span>Price (PHP)</span>
        <input name="price" type="number" min={0} step={1000} required defaultValue={initial?.price} />
      </label>

      <label className="field">
        <span>Status</span>
        <select name="status" defaultValue={initial?.status ?? 'Available'}>
          <option>Available</option>
          <option>Unavailable</option>
        </select>
      </label>

      <div className="field field-wide">
        <span>Location</span>
        {addingLocation ? (
          <>
            <div className="field-pair">
              <label className="field">
                <span>City</span>
                <input name="location_city" required maxLength={100} />
              </label>
              <label className="field">
                <span>Province</span>
                <input name="location_province" required maxLength={100} />
              </label>
            </div>
            <button type="button" className="link-btn" onClick={() => setAddingLocation(false)}>
              Choose an existing location
            </button>
          </>
        ) : (
          <>
            <select
              name="location_id"
              required
              value={selectedLocationId}
              onChange={(event) => setSelectedLocationId(event.target.value)}
            >
              <option value="" disabled>Select a location</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.city}, {location.province}
                </option>
              ))}
            </select>
            <button type="button" className="link-btn" onClick={() => setAddingLocation(true)}>
              Add a new city or province
            </button>
          </>
        )}
      </div>

      <label className="field">
        <span>Property type</span>
        <select name="type_id" required defaultValue={initial?.type?.id ?? ''}>
          <option value="" disabled>Select a type</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Bedrooms</span>
        <input name="bedrooms" type="number" min={0} max={20} required defaultValue={initial?.bedrooms ?? 1} />
      </label>

      <label className="field">
        <span>Bathrooms</span>
        <input name="bathrooms" type="number" min={0} max={20} required defaultValue={initial?.bathrooms ?? 1} />
      </label>

      <label className="field">
        <span>Floor area (sqm)</span>
        <input name="floor_area" type="number" min={1} step="0.1" required defaultValue={initial?.floor_area} />
      </label>

      <label className="field">
        <span>Contact number (optional)</span>
        <input
          name="contact_phone"
          type="tel"
          maxLength={40}
          defaultValue={initial?.contact_phone ?? ''}
        />
      </label>

      <label className="field">
        <span>Contact email (optional)</span>
        <input
          name="contact_email"
          type="email"
          maxLength={255}
          defaultValue={initial?.contact_email ?? ''}
        />
      </label>

      <label className="field field-wide">
        <span>{initial?.video ? 'Replace property video' : 'Property video'}</span>
        <input
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          disabled={saving}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0] ?? null;
            if (file && file.size > MAX_VIDEO_SIZE) {
              setSelectedVideo(null);
              setError('The property video must be 50 MB or smaller.');
            } else {
              setSelectedVideo(file);
              setError('');
            }
            event.currentTarget.value = '';
          }}
        />
        <small className="muted">MP4, WebM or MOV; up to 50 MB. A new upload replaces the current video.</small>
      </label>

      {selectedVideo && (
        <div className="field field-wide selected-upload">
          <span>Selected video: {selectedVideo.name}</span>
          <button
            type="button"
            className="link-btn"
            disabled={saving}
            onClick={() => setSelectedVideo(null)}
          >
            Cancel selected video
          </button>
        </div>
      )}

      {initial?.video && (
        <div className="field field-wide">
          <span>Current property video</span>
          <video className="admin-video-preview" controls preload="metadata" src={initial.video} />
          <label className="checkbox-field">
            <input name="remove_video" type="checkbox" value="1" disabled={saving} />
            <span>Remove current video</span>
          </label>
        </div>
      )}

      <label className="field field-wide">
        <span>{initial ? 'Add more photos' : 'Photos'}</span>
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={saving}
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            const oversized = files.filter((file) => file.size > MAX_IMAGE_SIZE);
            const validFiles = files.filter((file) => file.size <= MAX_IMAGE_SIZE);
            const remainingSlots = Math.max(0, 8 - selectedImages.length);
            setSelectedImages((current) => [...current, ...validFiles.slice(0, remainingSlots)]);
            if (files.length > remainingSlots) {
              setError('You can select up to 8 photos per upload.');
            } else if (oversized.length > 0) {
              setError('Each photo must be 1 MB or smaller.');
            } else {
              setError('');
            }
            event.currentTarget.value = '';
          }}
        />
        <small className="muted">The first photo becomes the main photo. Up to 8 photos per upload, 1 MB each.</small>
      </label>

      {selectedImages.length > 0 && (
        <div className="field field-wide">
          <span>Selected photos</span>
          <ul className="selected-uploads">
            {selectedImages.map((image, index) => (
              <li key={`${image.name}-${image.lastModified}-${index}`}>
                <span>{image.name}</span>
                <button
                  type="button"
                  className="link-btn"
                  disabled={saving}
                  onClick={() => setSelectedImages((current) => current.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {initial?.images && initial.images.length > 0 && (
        <div className="field field-wide">
          <span>Current photos</span>
          <div className="current-photos">
            {initial.images.map((img) => (
              <div className="current-photo" key={img.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt="" />
                <label className="checkbox-field">
                  <input name="remove_images[]" type="checkbox" value={img.id} disabled={saving} />
                  <span>Remove</span>
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="form-actions field-wide">
        <button className="btn btn-solid" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Save changes' : 'Add listing'}
        </button>
        <button type="button" className="btn btn-outline" onClick={() => router.push('/admin')}>
          Cancel
        </button>
      </div>
    </form>
  );
}
