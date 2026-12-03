'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCompare } from './CompareProvider';

const links = [
  { href: '/', label: 'Home' },
  { href: '/listings', label: 'Listings' },
  { href: '/compare', label: 'Compare' },
  { href: '/estimator', label: 'Estimator' },
];

export function Logo() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#F97316" />
      <polygon points="16,7 6,16 26,16" fill="#fff" />
      <rect x="9" y="16" width="14" height="9" fill="#fff" />
      <rect x="14" y="19" width="4" height="6" fill="#F97316" />
    </svg>
  );
}

export default function Navbar() {
  const path = usePathname();
  const { ids } = useCompare();

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link href="/" className="brand">
          <Logo />
          <span>Pinoy DreamHome Finder</span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          {links.map((l) => {
            const active = l.href === '/' ? path === '/' : path.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} className={active ? 'nav-link active' : 'nav-link'}>
                {l.label}
                {l.href === '/compare' && ids.length > 0 && <span className="count">{ids.length}</span>}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
