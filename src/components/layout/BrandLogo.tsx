import Link from 'next/link';
import { MdLocalMovies } from 'react-icons/md';

export interface BrandLogoProps {
  href?: string;
  compact?: boolean;
}

export function BrandLogo({ href = '/', compact = false }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 rounded-lg"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 text-white shadow-md shadow-rose-950/50">
        <MdLocalMovies className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-base font-bold tracking-tight text-[var(--text-primary)]">
            Cine<span className="text-rose-400">Reserva</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-widest text-[var(--text-muted)]">
            Ticketing
          </span>
        </span>
      )}
    </Link>
  );
}
