'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import PropertyForm from '@/components/PropertyForm';
import { adminFetch } from '@/lib/admin';
import { Property } from '@/lib/api';

export default function EditProperty() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch(`/admin/properties/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setProperty(d.data))
      .catch(() => setError('Could not load this listing.'));
  }, [id]);

  return (
    <div className="admin-page">
      <div className="page-head">
        <h1>Edit property</h1>
      </div>
      <div className="panel">
        {error ? <p className="alert">{error}</p> : property ? <PropertyForm initial={property} /> : <p className="muted">Loading...</p>}
      </div>
    </div>
  );
}
