import Link from 'next/link';
import { Property, peso } from '@/lib/api';
import Photo from './Photo';
import CompareButton from './CompareButton';

export default function PropertyCard({ p }: { p: Property }) {
  return (
    <article className="card">
      <Link href={`/listings/${p.id}`} className="card-photo" aria-label={p.title}>
        <Photo src={p.image} alt={p.title} />
        <span className="badge">For sale</span>
      </Link>
      <div className="card-body">
        <h3 className="card-title">
          <Link href={`/listings/${p.id}`}>{p.title}</Link>
        </h3>
        <p className="price">{peso(p.price)}</p>
        <p className="muted">
          {p.location?.city}, {p.location?.province}
        </p>
        <div className="card-foot">
          <p className="specs">
            <span>{p.bedrooms} bd</span>
            <span>{p.bathrooms} ba</span>
            <span>{p.floor_area} sqm</span>
          </p>
          <CompareButton id={p.id} size="sm" />
        </div>
      </div>
    </article>
  );
}
