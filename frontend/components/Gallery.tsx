'use client';

import { useState } from 'react';
import Photo from './Photo';

export default function Gallery({ urls, title }: { urls: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  // With no uploaded photos, show four stand-in pictures so the layout stays the same
  const slots: (string | null)[] = urls.length ? urls : [null, null, null, null];

  return (
    <div className="gallery">
      <Photo src={slots[index]} alt={title} className="gallery-main" />
      {slots.length > 1 && (
        <div className="gallery-thumbs">
          {slots.map((src, i) => (
            <button
              key={i}
              type="button"
              className={`thumb ${i === index ? 'thumb-active' : ''}`}
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
            >
              <Photo src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
