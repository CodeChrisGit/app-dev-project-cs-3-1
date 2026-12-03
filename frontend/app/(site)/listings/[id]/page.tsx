import Link from 'next/link';
import { notFound } from 'next/navigation';
import CompareButton from '@/components/CompareButton';
import Gallery from '@/components/Gallery';
import { getProperty, peso } from '@/lib/api';

export default async function PropertyDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProperty(id).catch(() => null);
  if (!p) notFound();

  const urls = p.images?.map((i) => i.url) ?? [];
  const available = p.status === 'Available';

  return (
    <div className="container page">
      <p className="crumbs">
        <Link href="/listings">Listings</Link> / <span>{p.title}</span>
      </p>

      <div className="details-layout">
        <div>
          <Gallery urls={urls} title={p.title} />
          {p.video && (
            <section className="panel property-video">
              <h2>Property video</h2>
              <video controls preload="metadata" src={p.video} />
            </section>
          )}
          <section className="panel">
            <h2>Description</h2>
            <p className="prose">{p.description || 'No description has been added for this property yet.'}</p>
          </section>
        </div>

        <aside className="panel summary">
          <h1>{p.title}</h1>
          <p className="muted">{p.location?.city}, {p.location?.province}</p>
          <span className={available ? 'pill pill-ok' : 'pill pill-off'}>{p.status}</span>

          <p className="muted small">Price</p>
          <p className="price price-lg">{peso(p.price)}</p>

          <div className="chips">
            <div><strong>{p.bedrooms}</strong><span>Beds</span></div>
            <div><strong>{p.bathrooms}</strong><span>Baths</span></div>
            <div><strong>{p.floor_area}</strong><span>sqm</span></div>
          </div>

          <p className="muted small">Property type</p>
          <p className="strong">{p.type?.name}</p>

          {(p.contact_phone || p.contact_email) && (
            <>
              <hr />
              <h2>Contact</h2>
              {p.contact_phone && (
                <a className="contact-link" href={`tel:${p.contact_phone.replace(/[^\d+]/g, '')}`}>
                  {p.contact_phone}
                </a>
              )}
              {p.contact_email && (
                <a className="contact-link" href={`mailto:${p.contact_email}`}>
                  {p.contact_email}
                </a>
              )}
            </>
          )}

          <hr />
          <CompareButton id={p.id} />
          <p className="muted small">
            Contact the owner or an authorized representative separately. Payments and negotiations are not handled on this site.
          </p>
        </aside>
      </div>
    </div>
  );
}
