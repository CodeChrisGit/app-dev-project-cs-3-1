'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { Logo } from '@/components/Navbar';
import { adminFetch, clearToken, getToken } from '@/lib/admin';

function subscribeToToken(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
}

function getTokenSnapshot() {
  return Boolean(getToken());
}

function getServerTokenSnapshot() {
  return false;
}

function PanelContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const authenticated = useSyncExternalStore(
    subscribeToToken,
    getTokenSnapshot,
    getServerTokenSnapshot,
  );

  useEffect(() => {
    if (!authenticated) router.replace('/admin/login');
  }, [authenticated, router]);

  async function logout() {
    try {
      await adminFetch('/admin/logout', { method: 'POST' });
    } catch {
      // the token is cleared below either way
    }
    clearToken();
    router.push('/admin/login');
  }

  if (!authenticated) return null;

  const items = [
    { href: '/admin', label: 'All listings', active: path === '/admin' || path.startsWith('/admin/properties/') && !path.endsWith('/new') },
    { href: '/admin/properties/new', label: 'Add property', active: path.endsWith('/new') },
  ];

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Logo />
          <div>
            <strong>DreamHome</strong>
            <span>Admin panel</span>
          </div>
        </div>
        <nav aria-label="Admin">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className={i.active ? 'side-link active' : 'side-link'}>
              {i.label}
            </Link>
          ))}
          <Link href="/" className="side-link">View website</Link>
        </nav>
        <button className="side-link side-logout" onClick={logout}>Log out</button>
      </aside>
      <div className="admin-main">{children}</div>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <PanelContent>{children}</PanelContent>
    </Suspense>
  );
}
