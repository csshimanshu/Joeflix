'use client';

import { useEffect, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { MovieCard } from '@/components/movie-card';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface Movie {
  id: number;
  title: string;
  name?: string;
  overview: string;
  poster_path: string;
  backdrop_path: string;
  release_date: string;
  first_air_date?: string;
  vote_average: number;
  media_type?: string;
}

const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

function SectionHeader({ title, href }: { title: string; href?: string }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <h2 className="text-xl md:text-2xl font-bold">{title}</h2>
      {href && (
        <Link href={href} className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors font-medium">
          See all <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function MovieRow({ title, movies, type = 'movie', href }: { title: string; movies: Movie[]; type?: 'movie' | 'tv'; href?: string }) {
  if (!movies.length) return null;
  return (
    <section className="py-4">
      <SectionHeader title={title} href={href} />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
        {movies.slice(0, 14).map((movie, index) => (
          <MovieCard
            key={movie.id}
            id={movie.id}
            title={movie.title || movie.name || 'Untitled'}
            posterPath={movie.poster_path}
            rating={movie.vote_average || 0}
            releaseDate={movie.release_date || movie.first_air_date}
            type={type}
            isPremium={(movie.vote_average || 0) > 7.5}
            index={index}
          />
        ))}
      </div>
    </section>
  );
}

function SkeletonRow() {
  return (
    <section className="py-4">
      <div className="h-7 w-48 skeleton mb-5" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="aspect-[2/3] skeleton" />
            <div className="h-4 w-3/4 skeleton" />
            <div className="h-3 w-1/2 skeleton" />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);
  const [popularMovies, setPopularMovies] = useState<Movie[]>([]);
  const [topRatedMovies, setTopRatedMovies] = useState<Movie[]>([]);
  const [nowPlayingMovies, setNowPlayingMovies] = useState<Movie[]>([]);
  const [popularTV, setPopularTV] = useState<Movie[]>([]);
  const [topRatedTV, setTopRatedTV] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAll = async () => {
      if (!TMDB_API_KEY) {
        setError('TMDB API key is not configured.');
        setIsLoading(false);
        return;
      }
      try {
        const endpoints = [
          `${TMDB_BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}`,
          `${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}`,
          `${TMDB_BASE_URL}/movie/top_rated?api_key=${TMDB_API_KEY}`,
          `${TMDB_BASE_URL}/movie/now_playing?api_key=${TMDB_API_KEY}`,
          `${TMDB_BASE_URL}/tv/popular?api_key=${TMDB_API_KEY}`,
          `${TMDB_BASE_URL}/tv/top_rated?api_key=${TMDB_API_KEY}`,
        ];
        const responses = await Promise.all(endpoints.map(url => fetch(url)));
        const data = await Promise.all(responses.map(r => r.json()));

        setTrendingMovies(data[0].results || []);
        setPopularMovies(data[1].results || []);
        setTopRatedMovies(data[2].results || []);
        setNowPlayingMovies(data[3].results || []);
        setPopularTV(data[4].results || []);
        setTopRatedTV(data[5].results || []);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load content. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (error) {
    return (
      <div className="container py-20 text-center">
        <div className="glass-card p-8 max-w-md mx-auto">
          <p className="text-red-400 font-medium mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="px-6 py-2 bg-primary text-primary-foreground rounded-full font-semibold hover:bg-primary/90 transition-colors">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="min-h-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Hero Slider */}
      {trendingMovies.length > 0 && (
        <section className="relative mb-8 w-full overflow-hidden">
          <Swiper
            modules={[Autoplay, Navigation, Pagination]}
            navigation
            pagination={{ clickable: true }}
            autoplay={{ delay: 6000, disableOnInteraction: false }}
            loop
            className="aspect-[2.2/1] w-full max-h-[65vh] rounded-xl overflow-hidden [&_.swiper-button-next]:hidden md:[&_.swiper-button-next]:flex [&_.swiper-button-prev]:hidden md:[&_.swiper-button-prev]:flex [&_.swiper-button-next]:text-white/70 [&_.swiper-button-prev]:text-white/70 [&_.swiper-button-next]:scale-75 [&_.swiper-button-prev]:scale-75 [&_.swiper-pagination-bullet]:bg-white/40 [&_.swiper-pagination-bullet-active]:bg-primary"
          >
            {trendingMovies.slice(0, 6).map((movie) => (
              <SwiperSlide key={movie.id}>
                <Link href={`/movies/${movie.id}`} className="relative block h-full w-full">
                  <img
                    src={`${TMDB_IMAGE_BASE_URL}/original${movie.backdrop_path}`}
                    alt={movie.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 pb-10 md:p-10 flex flex-col gap-2 md:gap-3">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.2 }}
                      className="max-w-2xl space-y-1.5 md:space-y-3 pr-2 md:pr-0"
                    >
                      <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold tracking-tight drop-shadow-2xl leading-tight">
                        {movie.title}
                      </h2>
                      <p className="text-xs sm:text-sm md:text-base text-gray-200 line-clamp-2 md:line-clamp-3 font-medium drop-shadow-md max-w-xl">
                        {movie.overview}
                      </p>
                    </motion.div>
                    
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.3 }}
                      className="flex items-center justify-end md:justify-start gap-2 md:gap-3 pt-1"
                    >
                      <span className="button-glow inline-flex items-center justify-center h-8 md:h-10 gap-1.5 md:gap-2 rounded-full bg-primary px-4 md:px-5 text-xs md:text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all">
                        <svg className="h-3.5 w-3.5 md:h-4 md:w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                        Watch Now
                      </span>
                      <span className="inline-flex items-center justify-center h-8 md:h-10 px-2.5 md:px-3 bg-black/50 backdrop-blur-md rounded-full ring-1 ring-white/10 text-amber-400 font-bold text-xs md:text-sm gap-1 shadow-xl">
                        ★ {(movie.vote_average || 0).toFixed(1)}
                      </span>
                    </motion.div>
                  </div>
                </Link>
              </SwiperSlide>
            ))}
          </Swiper>
        </section>
      )}

      {/* Content Sections */}
      <div className="container space-y-8 pb-12">
        {isLoading ? (
          <>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </>
        ) : (
          <>
            <MovieRow title="🔥 Trending This Week" movies={trendingMovies} href="/movies" />
            <div className="section-divider" />
            <MovieRow title="🍿 Now Playing in Theaters" movies={nowPlayingMovies} href="/movies" />
            <div className="section-divider" />
            <MovieRow title="⭐ Top Rated Movies" movies={topRatedMovies} href="/movies" />
            <div className="section-divider" />
            <MovieRow title="📺 Popular TV Shows" movies={popularTV} type="tv" href="/tv-shows" />
            <div className="section-divider" />
            <MovieRow title="🏆 Top Rated TV Shows" movies={topRatedTV} type="tv" href="/tv-shows" />
            <div className="section-divider" />
            <MovieRow title="🎬 Popular Movies" movies={popularMovies} href="/movies" />
          </>
        )}
      </div>
    </motion.div>
  );
}
