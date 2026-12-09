const configuredApiUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api').replace(/\/+$/, '');
const apiOrigin = /^https?:\/\//i.test(configuredApiUrl)
  ? configuredApiUrl
  : `https://${configuredApiUrl}`;
export const API_URL = apiOrigin.endsWith('/api') ? apiOrigin : `${apiOrigin}/api`;

export type Location = { id: number; city: string; province: string };
export type PropertyType = { id: number; name: string };

export type Property = {
  id: number;
  title: string;
  description: string | null;
  price: number;
  location?: Location;
  type?: PropertyType;
  bedrooms: number;
  bathrooms: number;
  floor_area: number;
  status: string;
  contact_phone?: string | null;
  contact_email?: string | null;
  video?: string | null;
  image?: string | null;
  images?: { id: number; url: string; is_primary: boolean }[];
};

export type Paginated<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
};

export const peso = (n: number) => '\u20b1' + Math.round(n).toLocaleString('en-PH');

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export const getProperties = (query = '') =>
  get<Paginated<Property>>(`/properties${query ? `?${query}` : ''}`);

export const getProperty = async (id: string | number) =>
  (await get<{ data: Property }>(`/properties/${id}`)).data;

export const getLocations = () => get<Location[]>('/locations');
export const getTypes = () => get<PropertyType[]>('/property-types');

export const getCompare = async (ids: number[]) =>
  ids.length ? (await get<{ data: Property[] }>(`/properties/compare?ids=${ids.join(',')}`)).data : [];
