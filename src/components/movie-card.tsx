'use client';

import Link from 'next/link';
import { Crown } from 'lucide-react';
import { motion } from 'framer-motion';

interface MovieCardProps {
  id: number;
  title: string;
  posterPath: string | null;
  rating: number;
  releaseDate?: string;
  type: 'movie' | 'tv';
  isPremium?: boolean;
  index?: number;
}

const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';
const PLACEHOLDER_POSTER = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="450" fill="%231a1d24"%3E%3Crect width="300" height="450"/%3E%3Ctext x="150" y="225" text-anchor="middle" fill="%23555" font-size="16"%3ENo Image%3C/text%3E%3C/svg%3E';

export function MovieCard({ id, title, posterPath, rating, releaseDate, type, isPremium = false, index = 0 }: MovieCardProps) {
  const year = releaseDate ? new Date(releaseDate).getFullYear() : '';
  const formattedRating = rating > 0 ? rating.toFixed(1) : 'NR';
  const imgSrc = posterPath ? `${TMDB_IMAGE_BASE_URL}/w500${posterPath}` : PLACEHOLDER_POSTER;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.5), ease: [0.25, 0.46, 0.45, 0.94] }}
      className="w-full"
    >
      <Link href={`/${type === 'movie' ? 'movies' : 'tv-shows'}/${id}`} className="group flex flex-col gap-2 cursor-pointer w-full">
        {/* Poster */}
        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-accent">
          <img
            src={imgSrc}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
            loading="lazy"
          />

          {/* Year Badge */}
          {year && !isNaN(Number(year)) && (
            <div className="absolute top-2 left-2 rounded-md bg-emerald-500 px-2 py-0.5 text-xs font-bold text-white shadow-lg">
              {year}
            </div>
          )}

          {/* Premium Badge */}
          {isPremium && (
            <div className="absolute top-2 right-2 rounded-md bg-amber-500/90 backdrop-blur-sm px-1.5 py-1 shadow-lg">
              <Crown className="h-3 w-3 text-white" />
            </div>
          )}

          {/* Rating Badge */}
          <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-md px-2 py-0.5 text-xs font-bold text-amber-400 shadow-xl ring-1 ring-white/10">
            ★ {formattedRating}
          </div>

          {/* Hover Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 transition-all duration-400 group-hover:opacity-100 flex items-center justify-center">
            <motion.div
              className="rounded-full bg-primary/90 backdrop-blur-sm p-3.5 shadow-2xl shadow-primary/30"
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.95 }}
            >
              <svg className="h-6 w-6 text-primary-foreground ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </motion.div>
          </div>
        </div>

        {/* Info */}
        <div className="px-0.5">
          <h3 className="line-clamp-1 text-sm font-semibold text-foreground group-hover:text-primary transition-colors duration-200">
            {title}
          </h3>
          <p className="line-clamp-1 text-xs text-muted-foreground mt-0.5">
            {type === 'movie' ? 'Movie' : 'TV Series'}
          </p>
        </div>
      </Link>
    </motion.div>
  );
}
