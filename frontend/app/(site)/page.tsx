import Link from 'next/link';
import HouseArt from '@/components/HouseArt';
import PropertyCard from '@/components/PropertyCard';
import { getLocations, getProperties, getTypes, Location, Property, PropertyType } from '@/lib/api';

const budgets = [
  { value: 2000000, label: 'Up to \u20b12M' },
  { value: 3000000, label: 'Up to \u20b13M' },
  { value: 5000000, label: 'Up to \u20b15M' },
  { value: 8000000, label: 'Up to \u20b18M' },
  { value: 10000000, label: 'Up to \u20b110M' },
];

export default async function Home() {
  let featured: Property[] = [];
  let locations: Location[] = [];
  let types: PropertyType[] = [];
  let failed = false;

  try {
    const [list, l, t] = await Promise.all([getProperties(), getLocations(), getTypes()]);
    featured = list.data.slice(0, 3);
    locations = l;
    types = t;
  } catch {
    failed = true;
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1>Find your dream home</h1>
            <p>Search, filter and compare homes in one place.</p>
          </div>
          <HouseArt className="hero-art" />
        </div>
      </section>

      <div className="container">
        <form action="/listings" className="search-card" aria-label="Search properties">
          <label>
            <span>Location</span>
            <select name="location_id" defaultValue="">
              <option value="">Any location</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.city}, {l.province}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Property type</span>
            <select name="type_id" defaultValue="">
              <option value="">Any type</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Budget</span>
            <select name="max_price" defaultValue="">
              <option value="">Any price</option>
              {budgets.map((b) => (
                <option key={b.value} value={b.value}>{b.label}</option>
              ))}
            </select>
          </label>
          <button className="btn btn-solid btn-lg">Search</button>
        </form>

        <section className="section">
          <div className="section-head">
            <h2>Featured listings</h2>
            <Link href="/listings" className="link">View all listings</Link>
          </div>

          {failed ? (
            <p className="alert">
              Could not reach the API. Start the Laravel server with <code>php artisan serve</code> and refresh.
            </p>
          ) : featured.length === 0 ? (
            <p className="muted">No listings yet. Add some from the admin dashboard.</p>
          ) : (
            <div className="grid grid-3">
              {featured.map((p) => (
                <PropertyCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </section>

        <section className="callout">
          <div>
            <h2>Is the asking price fair?</h2>
            <p>Enter the bedrooms, bathrooms, floor area and land area to see an estimated price.</p>
          </div>
          <Link href="/estimator" className="btn btn-light btn-lg">Estimate a price</Link>
        </section>
      </div>
    </>
  );
}
