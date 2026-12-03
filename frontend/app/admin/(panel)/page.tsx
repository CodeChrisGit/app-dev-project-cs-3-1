'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/admin';
import Photo from '@/components/Photo';
import { Paginated, Property, peso } from '@/lib/api';

type PriceRange = 'under_2m' | '2m_to_5m' | '5m_to_10m' | '10m_plus';

type DashboardData = {
  total: number;
  available: number;
  unavailable: number;
  average_price: number;
  by_type: { name: string; count: number }[];
  price_ranges: { range: PriceRange; count: number }[];
};

const PRICE_RANGE_LABELS: Record<PriceRange, string> = {
  under_2m: 'Under ₱2M',
  '2m_to_5m': '₱2M–₱5M',
  '5m_to_10m': '₱5M–₱10M',
  '10m_plus': '₱10M and above',
};

export default function Dashboard() {
  const [rows, setRows] = useState<Property[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData>({
    total: 0,
    available: 0,
    unavailable: 0,
    average_price: 0,
    by_type: [],
    price_ranges: [],
  });
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page) });
    if (q) params.set('q', q);

    Promise.all([
      adminFetch(`/admin/properties?${params}`).then((response) => {
        if (!response.ok) throw new Error('Could not load property listings');
        return response.json() as Promise<Paginated<Property>>;
      }),
      adminFetch('/admin/dashboard').then((response) => {
        if (!response.ok) throw new Error('Could not load dashboard data');
        return response.json() as Promise<DashboardData>;
      }),
    ])
      .then(([list, stats]) => {
        if (!active) return;
        setRows(list.data);
        setLastPage(list.meta.last_page);
        setDashboard(stats);
        setError('');
      })
      .catch(() => {
        if (active) setError('Could not load listings. Is the Laravel API running?');
      });

    return () => {
      active = false;
    };
  }, [page, q, refresh]);

  const maxTypeCount = Math.max(1, ...dashboard.by_type.map((item) => item.count));
  const maxPriceCount = Math.max(1, ...dashboard.price_ranges.map((item) => item.count));

  async function remove(p: Property) {
    if (!window.confirm(`Delete "${p.title}"? This also removes its photos.`)) return;
    await adminFetch(`/admin/properties/${p.id}`, { method: 'DELETE' });
    setRefresh((current) => current + 1);
  }

  return (
    <div className="admin-page">
      <div className="page-head">
        <div>
          <h1>Manage listings</h1>
          <p className="muted">Add, edit or remove property listings.</p>
        </div>
        <Link href="/admin/properties/new" className="btn btn-solid">Add new listing</Link>
      </div>

      <div className="stats">
        <div><strong>{dashboard.total}</strong><span>Total properties</span></div>
        <div><strong>{dashboard.available}</strong><span>Available</span></div>
        <div><strong>{dashboard.unavailable}</strong><span>Unavailable</span></div>
        <div><strong>{peso(dashboard.average_price)}</strong><span>Average price</span></div>
      </div>

      {error && <p className="alert">{error}</p>}

      <div className="dashboard-charts">
        <section className="panel chart-card">
          <h2>Availability</h2>
          {[
            { label: 'Available', count: dashboard.available, className: 'bar-available' },
            { label: 'Unavailable', count: dashboard.unavailable, className: 'bar-unavailable' },
          ].map((item) => (
            <div className="chart-row" key={item.label}>
              <div className="chart-label"><span>{item.label}</span><strong>{item.count}</strong></div>
              <div className="bar-track">
                <div
                  className={`bar-fill ${item.className}`}
                  style={{ width: `${dashboard.total ? (item.count / dashboard.total) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="panel chart-card">
          <h2>Properties by type</h2>
          {dashboard.by_type.length === 0 ? (
            <p className="muted chart-empty">No property data yet.</p>
          ) : dashboard.by_type.map((item) => (
            <div className="chart-row" key={item.name}>
              <div className="chart-label"><span>{item.name}</span><strong>{item.count}</strong></div>
              <div className="bar-track">
                <div
                  className="bar-fill bar-type"
                  style={{ width: `${(item.count / maxTypeCount) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="panel chart-card chart-card-wide">
          <h2>Properties by price range</h2>
          {dashboard.price_ranges.length === 0 ? (
            <p className="muted chart-empty">No property data yet.</p>
          ) : dashboard.price_ranges.map((item) => (
            <div className="chart-row" key={item.range}>
              <div className="chart-label">
                <span>{PRICE_RANGE_LABELS[item.range]}</span>
                <strong>{item.count}</strong>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill bar-price"
                  style={{ width: `${(item.count / maxPriceCount) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </section>
      </div>

      <div className="panel table-panel">
        <input
          className="search-input"
          placeholder="Search by title"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
        />
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Title</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><Photo src={p.image} alt="" className="admin-thumb" /></td>
                  <td>
                    <strong>{p.title}</strong>
                    <span className="muted small block">{p.location?.city}, {p.location?.province}</span>
                  </td>
                  <td className="price">{peso(p.price)}</td>
                  <td>
                    <span className={p.status === 'Available' ? 'pill pill-ok' : 'pill pill-off'}>{p.status}</span>
                  </td>
                  <td className="actions">
                    <Link href={`/admin/properties/${p.id}`} className="link">Edit</Link>
                    <button className="link-btn danger" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && !error && (
                <tr><td colSpan={5} className="muted">No listings found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {lastPage > 1 && (
          <div className="pager">
            <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">Page {page} of {lastPage}</span>
            <button className="btn btn-outline btn-sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
