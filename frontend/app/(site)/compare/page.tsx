'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Photo from '@/components/Photo';
import { useCompare } from '@/components/CompareProvider';
import { getCompare, peso, Property } from '@/lib/api';

export default function ComparePage() {
  const { ids, remove, clear } = useCompare();
  const [result, setResult] = useState<{
    ids: number[];
    items: Property[];
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (ids.length === 0) return;
    let alive = true;
    getCompare(ids)
      .then((rows) => {
        if (!alive) return;
        const items = ids
          .map((id) => rows.find((property) => property.id === id))
          .filter((property): property is Property => property !== undefined);
        setResult({ ids, items, error: null });
      })
      .catch(() => {
        if (alive) {
          setResult({
            ids,
            items: [],
            error: 'Could not load the properties. Is the Laravel API running?',
          });
        }
      });
    return () => {
      alive = false;
    };
  }, [ids]);

  const resultMatchesSelection =
    result !== null &&
    result.ids.length === ids.length &&
    result.ids.every((id, index) => id === ids[index]);
  const items = resultMatchesSelection ? result.items : [];
  const error = resultMatchesSelection ? result.error : null;
  const loading = ids.length > 0 && !resultMatchesSelection;
  const lowest = items.length > 1 ? Math.min(...items.map((i) => i.price)) : null;

  const rows: { label: string; value: (p: Property) => React.ReactNode }[] = [
    { label: 'Location', value: (p) => `${p.location?.city}, ${p.location?.province}` },
    { label: 'Property type', value: (p) => p.type?.name },
    { label: 'Bedrooms', value: (p) => p.bedrooms },
    { label: 'Bathrooms', value: (p) => p.bathrooms },
    { label: 'Floor area', value: (p) => `${p.floor_area} sqm` },
    {
      label: 'Status',
      value: (p) => <span className={p.status === 'Available' ? 'ok' : 'off'}>{p.status}</span>,
    },
  ];

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Compare properties</h1>
        {ids.length > 0 && (
          <button className="btn btn-outline btn-sm" onClick={clear}>Clear all</button>
        )}
      </div>

      {error && <p className="alert">{error}</p>}

      {ids.length === 0 ? (
        <div className="empty">
          <h2>Nothing to compare yet</h2>
          <p className="muted">Press &quot;Add to compare&quot; on up to 3 listings to see them side by side.</p>
          <Link href="/listings" className="btn btn-solid">Browse listings</Link>
        </div>
      ) : loading && items.length === 0 ? (
        <p className="muted">Loading...</p>
      ) : (
        <div className="table-wrap">
          <table className="compare">
            <thead>
              <tr>
                <th />
                {items.map((p) => (
                  <th key={p.id}>
                    <Photo src={p.image} alt={p.title} className="compare-photo" />
                    <Link href={`/listings/${p.id}`} className="compare-title">{p.title}</Link>
                    <span className="price">{peso(p.price)}</span>
                    {lowest === p.price && <span className="pill pill-ok">Lowest price</span>}
                    <button className="link-btn" onClick={() => remove(p.id)}>Remove</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  {items.map((p) => (
                    <td key={p.id}>{r.value(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
