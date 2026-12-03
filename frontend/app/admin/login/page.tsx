'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/Navbar';
import { API_URL } from '@/lib/api';
import { TOKEN_KEY, errorMessage } from '@/lib/admin';

export default function AdminLogin() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      if (!res.ok) {
        setError(await errorMessage(res));
        return;
      }
      const data = await res.json();
      window.localStorage.setItem(TOKEN_KEY, data.token);
      router.push('/admin');
    } catch {
      setError('Could not reach the API. Start the Laravel server and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-bg">
      <form className="login-card" onSubmit={onSubmit}>
        <Logo />
        <h1>Admin login</h1>
        <p className="muted">Sign in to manage property listings.</p>

        {error && <p className="alert" role="alert">{error}</p>}

        <label className="field">
          <span>Email</span>
          <input name="email" type="email" required autoComplete="username" defaultValue="admin@dreamhome.test" />
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" required autoComplete="current-password" />
        </label>

        <button className="btn btn-solid btn-lg" disabled={loading}>
          {loading ? 'Logging in...' : 'Log in'}
        </button>
        <p className="muted small center">Authorized staff only</p>
      </form>
    </div>
  );
}
