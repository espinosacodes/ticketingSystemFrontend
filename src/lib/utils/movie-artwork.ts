export interface MovieArtworkTheme {
  gradient: string;
  accentBadge: string;
  initials: string;
}

const GENRE_GRADIENTS: Record<string, { gradient: string; accentBadge: string }> = {
  'sci-fi': {
    gradient: 'from-indigo-950 via-slate-900 to-cyan-950',
    accentBadge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  },
  acción: {
    gradient: 'from-rose-950 via-slate-900 to-amber-950',
    accentBadge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  },
  accion: {
    gradient: 'from-rose-950 via-slate-900 to-amber-950',
    accentBadge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  },
  drama: {
    gradient: 'from-amber-950 via-stone-900 to-slate-950',
    accentBadge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  },
  terror: {
    gradient: 'from-red-950 via-neutral-950 to-zinc-900',
    accentBadge: 'bg-red-500/20 text-red-300 border-red-500/30',
  },
  comedia: {
    gradient: 'from-emerald-950 via-slate-900 to-teal-950',
    accentBadge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
  animación: {
    gradient: 'from-fuchsia-950 via-purple-950 to-indigo-950',
    accentBadge: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30',
  },
};

const FALLBACK_THEME = {
  gradient: 'from-slate-900 via-zinc-900 to-rose-950',
  accentBadge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
};

export function getMovieArtworkTheme(title: string, genre: string): MovieArtworkTheme {
  const normalizedGenre = genre.trim().toLowerCase();
  const matched = GENRE_GRADIENTS[normalizedGenre] ?? FALLBACK_THEME;

  const words = title.trim().split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase()
      : title.trim().slice(0, 2).toUpperCase();

  return {
    ...matched,
    initials: initials || 'CR',
  };
}
