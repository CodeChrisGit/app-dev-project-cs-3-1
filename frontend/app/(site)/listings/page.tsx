import Link from 'next/link';
import PropertyCard from '@/components/PropertyCard';
import { getLocations, getProperties, getTypes, Location, Paginated, Property, PropertyType } from '@/lib/api';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const KEYS = ['location_id', 'type_id', 'min_price', 'max_price', 'bedrooms', 'q', 'sort'];

export default async function Listings({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const value = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) ?? '';
  };

  const base = new URLSearchParams();
  for (const k of KEYS) if (value(k)) base.set(k, value(k));
  const page = Number(value('page')) || 1;
  const query = new URLSearchParams(base);
  if (page > 1) query.set('page', String(page));

  let result: Paginated<Property> | null = null;
  let locations: Location[] = [];
  let types: PropertyType[] = [];
  let failed = false;

  try {
    [result, locations, types] = await Promise.all([getProperties(query.toString()), getLocations(), getTypes()]);
  } catch {
    failed = true;
  }

  const pageHref = (n: number) => {
    const q = new URLSearchParams(base);
    q.set('page', String(n));
    return `/listings?${q.toString()}`;
  };

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1>Browse properties</h1>
          {result && <p className="muted">Showing {result.meta.total} listings</p>}
        </div>
      </div>

      <div className="listing-layout">
        <form className="filters" action="/listings">
          <h2>Filters</h2>
          <label>
            <span>Search</span>
            <input name="q" defaultValue={value('q')} placeholder="Title or keyword" />
          </label>
          <label>
            <span>Location</span>
            <select name="location_id" defaultValue={value('location_id')}>
              <option value="">Any location</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.city}, {l.province}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Property type</span>
            <select name="type_id" defaultValue={value('type_id')}>
              <option value="">Any type</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </label>
          <div className="field-pair">
            <label>
              <span>Min price</span>
              <input name="min_price" type="number" min={0} step={100000} defaultValue={value('min_price')} placeholder="0" />
            </label>
            <label>
              <span>Max price</span>
              <input name="max_price" type="number" min={0} step={100000} defaultValue={value('max_price')} placeholder="Any" />
            </label>
          </div>
          <label>
            <span>Bedrooms (at least)</span>
            <select name="bedrooms" defaultValue={value('bedrooms')}>
              <option value="">Any</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}+</option>
              ))}
            </select>
          </label>
          <label>
            <span>Sort by</span>
            <select name="sort" defaultValue={value('sort')}>
              <option value="">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </label>
          <button className="btn btn-solid">Apply filters</button>
          <Link href="/listings" className="link center">Reset filters</Link>
        </form>

        <section aria-live="polite">
          {failed ? (
            <p className="alert">
              Could not reach the API. Start the Laravel server with <code>php artisan serve</code> and refresh.
            </p>
          ) : result && result.data.length === 0 ? (
            <div className="empty">
              <h2>No properties match your filters</h2>
              <p className="muted">Try a wider price range or remove a filter.</p>
              <Link href="/listings" className="btn btn-outline">Reset filters</Link>
            </div>
          ) : (
            <>
              <div className="grid grid-2">
                {result?.data.map((p) => <PropertyCard key={p.id} p={p} />)}
              </div>
              {result && result.meta.last_page > 1 && (
                <nav className="pager" aria-label="Pages">
                  {page > 1 ? <Link className="btn btn-outline" href={pageHref(page - 1)}>Previous</Link> : <span />}
                  <span className="muted">Page {result.meta.current_page} of {result.meta.last_page}</span>
                  {page < result.meta.last_page ? <Link className="btn btn-outline" href={pageHref(page + 1)}>Next</Link> : <span />}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
