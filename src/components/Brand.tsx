import { Link } from 'react-router-dom';

export const asset = (p: string) => `${import.meta.env.BASE_URL}assets/${p}`;

export function Brand({ to = '/', compact = false }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 rounded-md" aria-label="OPPORTUNITY">
      <img src={asset('brand/logo.jpeg')} alt="" className="size-9 rounded-md object-cover" />
      {!compact && <span className="text-lg font-bold tracking-tight text-slate-900">OPPORTUNITY</span>}
    </Link>
  );
}

export function EuFunding() {
  return <img src={asset('brand/EuropeanPicture.png')} alt="Co-funded by the Erasmus+ Programme of the European Union" className="h-10 w-auto" />;
}
