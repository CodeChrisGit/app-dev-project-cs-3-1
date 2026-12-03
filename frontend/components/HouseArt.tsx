// Simple house drawing used for the hero and as a stand-in when a listing has no photo
export default function HouseArt({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 150" aria-hidden="true">
      <rect x="40" y="70" width="120" height="70" fill="#fff" />
      <polygon points="24,72 100,16 176,72" fill="#C2410C" />
      <rect x="88" y="96" width="24" height="44" rx="2" fill="#F97316" />
      <rect x="54" y="88" width="24" height="24" rx="2" fill="#FFEDD5" />
      <rect x="122" y="88" width="24" height="24" rx="2" fill="#FFEDD5" />
      <rect x="130" y="30" width="14" height="28" fill="#9A3412" />
    </svg>
  );
}
