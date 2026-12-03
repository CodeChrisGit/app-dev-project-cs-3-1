'use client';

import { useState } from 'react';
import HouseArt from '@/components/HouseArt';
import { API_URL, peso } from '@/lib/api';

export default function EstimatorPage() {
  const [price, setPrice] = useState<number | null>(null);
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = {
      bedrooms: Number(form.get('bedrooms')),
      bathrooms: Number(form.get('bathrooms')),
      floor_area: Number(form.get('floor_area')),
      land_area: Number(form.get('land_area')),
    };

    setLoading(true);
    setError('');
    setPrice(null);

    try {
      const res = await fetch(`${API_URL}/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        const first = data.errors ? (Object.values(data.errors) as string[][])[0]?.[0] : null;
        setError(first ?? data.message ?? 'The estimate could not be made.');
        return;
      }
      setPrice(data.estimated_price);
      setSummary(
        `${body.bedrooms} bd, ${body.bathrooms} ba, ${body.floor_area} sqm floor, ${body.land_area} sqm land`,
      );
    } catch {
      setError('Could not reach the API. Start the Laravel server and the Python estimator, then try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Estimate a house price</h1>
      </div>

      <div className="estimator">
        <form className="panel form-single" onSubmit={onSubmit}>
          <h2>Property details</h2>
          <p className="muted">Enter four details, then click Predict.</p>

          <label className="field">
            <span>Bedrooms</span>
            <input name="bedrooms" type="number" min={1} max={20} step={1} required defaultValue={3} />
          </label>
          <label className="field">
            <span>Bathrooms</span>
            <input name="bathrooms" type="number" min={1} max={20} step={1} required defaultValue={2} />
          </label>
          <label className="field">
            <span>Floor area (sqm)</span>
            <input name="floor_area" type="number" min={10} max={2000} step="any" required defaultValue={90} />
          </label>
          <label className="field">
            <span>Land area (sqm)</span>
            <input name="land_area" type="number" min={0} max={10000} step="any" required defaultValue={100} />
            <small className="muted">Use 0 for a condominium unit.</small>
          </label>

          <button className="btn btn-solid btn-lg" disabled={loading}>
            {loading ? 'Predicting...' : 'Predict'}
          </button>
        </form>

        <section className="result" aria-live="polite">
          <HouseArt className="result-art" />
          {error ? (
            <>
              <h2>No estimate yet</h2>
              <p>{error}</p>
            </>
          ) : price === null ? (
            <>
              <h2>Your estimate appears here</h2>
              <p>Fill in the details and click Predict.</p>
            </>
          ) : (
            <>
              <p className="result-label">Estimated price</p>
              <p className="result-price">{peso(price)}</p>
              <p className="result-chip">{summary}</p>
              <p className="result-note">
                Estimate only, from a trained machine learning model. It is not an appraisal.
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
