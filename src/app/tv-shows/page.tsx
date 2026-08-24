'use client';

import { useEffect, useState } from 'react';
import { FilterRow } from '@/components/filter-row';
import { MovieCard } from '@/components/movie-card';
import { motion } from 'framer-motion';

interface TVShow {
  id: number;
  name: string;
  overview: string;
  poster_path: string;
  first_air_date: string;
  vote_average: number;
}

const genresList = ['Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama', 'Family', 'Fantasy', 'History', 'Horror', 'Music', 'Mystery', 'Romance', 'Sci-Fi', 'Thriller', 'War'];
const yearsList = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2010s', '2000s', '1990s'];
const sortList = ['ForYou', 'Hottest', 'Latest', 'Rating'];

export default function TVShowsPage() {
  const [shows, setShows] = useState<TVShow[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [genre, setGenre] = useState('All');
  const [year, setYear] = useState('All');
  const [sortBy, setSortBy] = useState('ForYou');

  const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

  useEffect(() => {
    const fetchTVShows = async () => {
      if (!TMDB_API_KEY) return;
      setIsLoading(true);
      try {
        let tmdbSort = 'popularity.desc';
        if (sortBy === 'Rating') tmdbSort = 'vote_average.desc';
        if (sortBy === 'Latest') tmdbSort = 'first_air_date.desc';

        const response = await fetch(
          `${TMDB_BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&page=${currentPage}&sort_by=${tmdbSort}&vote_count.gte=50`
        );
        const data = await response.json();
        setShows(data.results || []);
        setTotalPages(Math.min(data.total_pages || 1, 500));
      } catch (error) {
        console.error('Error fetching TV shows:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTVShows();
  }, [currentPage, sortBy, genre, year, TMDB_API_KEY]);

  return (
    <motion.div
      className="container py-6 space-y-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {/* Filters */}
      <div className="glass-card p-4 space-y-1">
        <FilterRow label="Genre" options={genresList} activeOption={genre} onChange={setGenre} />
        <FilterRow label="Year" options={yearsList} activeOption={year} onChange={setYear} />
        <FilterRow label="Sort by" options={sortList} activeOption={sortBy} onChange={setSortBy} />
      </div>

      <h1 className="text-2xl md:text-3xl font-bold">Watch Free TV Shows Online</h1>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[2/3] skeleton" />
              <div className="h-4 w-3/4 skeleton" />
              <div className="h-3 w-1/2 skeleton" />
            </div>
          ))}
        </div>
      ) : shows.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-lg">No TV shows found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7">
          {shows.map((show, index) => (
            <MovieCard
              key={show.id}
              id={show.id}
              title={show.name}
              posterPath={show.poster_path}
              rating={show.vote_average}
              releaseDate={show.first_air_date}
              type="tv"
              isPremium={(show.vote_average || 0) > 7.5}
              index={index}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && shows.length > 0 && (
        <div className="flex justify-center items-center gap-3 pt-4">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="rounded-full bg-accent px-5 py-2 text-sm font-semibold hover:bg-primary hover:text-primary-foreground transition-all disabled:opacity-30 disabled:pointer-events-none"
          >
            Previous
          </button>
          <span className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="rounded-full bg-accent px-5 py-2 text-sm font-semibold hover:bg-primary hover:text-primary-foreground transition-all disabled:opacity-30 disabled:pointer-events-none"
          >
            Next
          </button>
        </div>
      )}
    </motion.div>
  );
}