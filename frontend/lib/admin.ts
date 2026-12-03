import { API_URL } from './api';

export const TOKEN_KEY = 'admin_token';

export const getToken = () =>
  typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY);

export const clearToken = () => window.localStorage.removeItem(TOKEN_KEY);

// Fetch helper for the admin API: adds the token and sends the user to the login page when it expires
export async function adminFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status === 401 || res.status === 403) {
    clearToken();
    window.location.href = '/admin/login';
    throw new Error('Session expired');
  }
  return res;
}

// Turn a Laravel validation error response into one readable message
export async function errorMessage(res: Response) {
  try {
    const data = await res.json();
    const first = data.errors ? Object.values(data.errors as Record<string, string[]>)[0]?.[0] : null;
    return first ?? data.message ?? 'Something went wrong.';
  } catch {
    return 'Something went wrong.';
  }
}
