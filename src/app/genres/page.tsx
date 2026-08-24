'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

interface Genre {
  id: number;
  name: string;
}

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average: number;
}

export default function GenresPage() {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<Genre | null>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
  const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const response = await fetch(
          `${TMDB_BASE_URL}/genre/movie/list?api_key=${TMDB_API_KEY}`
        );
        const data = await response.json();
        setGenres(data.genres);
        // Set Action genre (ID: 28) as default
        const actionGenre = data.genres.find((genre: Genre) => genre.id === 28);
        if (actionGenre) {
          setSelectedGenre(actionGenre);
        }
      } catch (error) {
        console.error('Error fetching genres:', error);
      }
    };

    fetchGenres();
  }, [TMDB_API_KEY]);

  useEffect(() => {
    if (selectedGenre) {
      const fetchMoviesByGenre = async () => {
        try {
          const response = await fetch(
            `${TMDB_BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&with_genres=${selectedGenre.id}&page=${currentPage}`
          );
          const data = await response.json();
          setMovies(data.results);
          setTotalPages(data.total_pages);
        } catch (error) {
          console.error('Error fetching movies:', error);
        }
      };

      fetchMoviesByGenre();
    }
  }, [selectedGenre, currentPage, TMDB_API_KEY]);

  return (
    <div className="container py-8 space-y-6">
      <h1 className="text-4xl font-bold">Genres</h1>

      <div className="flex flex-wrap gap-2">
        {genres.map((genre) => (
          <Button
            key={genre.id}
            variant={selectedGenre?.id === genre.id ? 'default' : 'outline'}
            onClick={() => {
              setSelectedGenre(genre);
              setCurrentPage(1);
            }}
            className="hover-effect"
          >
            {genre.name}
          </Button>
        ))}
      </div>

      {selectedGenre && (
        <>
          <h2 className="text-2xl font-semibold">{selectedGenre.name} Movies</h2>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {movies.map((movie) => (
              <div
                key={movie.id}
                className="group relative overflow-hidden rounded-modern card-shadow cursor-pointer"
                onClick={() => window.location.href = `/movies/${movie.id}`}
              >
                <img
                  src={`${TMDB_IMAGE_BASE_URL}/w500${movie.poster_path}`}
                  alt={movie.title}
                  className="aspect-[2/3] w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center transform scale-0 transition-transform duration-200 group-hover:scale-100 hover:bg-primary/80">
                      <svg
                        className="w-8 h-8 text-white"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                  <div className="absolute bottom-0 p-4 space-y-2">
                    <h3 className="font-bold">{movie.title}</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-yellow-400">★</span>
                      <span>{movie.vote_average.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center gap-2">
            <Button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              variant="outline"
            >
              Previous
            </Button>
            <Button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              variant="outline"
            >
              Next
            </Button>
          </div>
        </>
      )}
    </div>
  );
}