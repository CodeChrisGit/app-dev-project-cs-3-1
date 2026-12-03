'use client';

import { useCompare } from './CompareProvider';

export default function CompareButton({ id, size = 'md' }: { id: number; size?: 'sm' | 'md' }) {
  const { has, toggle, full } = useCompare();
  const picked = has(id);
  const blocked = !picked && full;

  return (
    <button
      type="button"
      className={`btn ${size === 'sm' ? 'btn-sm' : ''} ${picked ? 'btn-solid' : 'btn-outline'}`}
      onClick={() => toggle(id)}
      disabled={blocked}
      title={blocked ? 'You can compare up to 3 properties' : undefined}
    >
      {picked ? 'Added to compare' : 'Add to compare'}
    </button>
  );
}
