import HouseArt from './HouseArt';

type Props = { src?: string | null; alt: string; className?: string };

export default function Photo({ src, alt, className = '' }: Props) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`photo ${className}`} />;
  }
  return (
    <div className={`photo photo-empty ${className}`} role="img" aria-label={alt}>
      <HouseArt className="photo-art" />
    </div>
  );
}
