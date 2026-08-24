'use client';

import { useEffect, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

interface Movie {
  id: number;
  title: string;
  overview: string;
  poster_path: string;
  backdrop_path: string;
  release_date: string;
  vote_average: number;
}

const TIMEOUT_DURATION = 10000; // 10 seconds timeout
const MAX_RETRIES = 3;

const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

if (!TMDB_API_KEY) {
  console.error('TMDB API key is not configured. Please check your environment variables.');
}

interface FetchOptions extends RequestInit {
  headers?: HeadersInit;
}

const fetchWithTimeout = async (url: string, options: FetchOptions = {}) => {
  if (!TMDB_API_KEY) {
    throw new Error('TMDB API key is not configured');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_DURATION);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Authorization': `Bearer ${TMDB_API_KEY}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.status_message || 'Unknown error'}`);
    }
    return response;
  } catch (error: unknown) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out');
    }
    throw error;
  }
};

const fetchWithRetry = async (url: string, retries = MAX_RETRIES) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await fetchWithTimeout(url);
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i))); // Exponential backoff
    }
  }
};

export default function Home() {
  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchTrendingMovies = async () => {
    try {
      setError(null);
      setIsLoading(true);
      const response = await fetchWithRetry(
        `${TMDB_BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}&page=${currentPage}`
      );
      if (!response) {
        throw new Error('Failed to fetch trending movies');
      }
      const data = await response.json();
      setTrendingMovies(data.results);
      setTotalPages(data.total_pages);
    } catch (error) {
      console.error('Error fetching trending movies:', error);
      setError('Failed to load trending movies. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    fetchTrendingMovies();
  }, [currentPage]);

  return (
    <div className="min-h-screen">
      {/* Featured Movies Slider */}
      <section className="relative mb-12">
        <Swiper
          modules={[Autoplay, Navigation, Pagination]}
          navigation
          pagination={{ clickable: true }}
          autoplay={{ delay: 5000, disableOnInteraction: false }}
          className="aspect-[2/1] w-full max-h-[70vh] rounded-xl overflow-hidden [&_.swiper-button-next]:scale-[0.6] [&_.swiper-button-prev]:scale-[0.6] md:[&_.swiper-button-next]:scale-100 md:[&_.swiper-button-prev]:scale-100 [&_.swiper-button-next]:w-[30px] [&_.swiper-button-prev]:w-[30px] md:[&_.swiper-button-next]:w-[44px] md:[&_.swiper-button-prev]:w-[44px] [&_.swiper-button-next]:h-[30px] [&_.swiper-button-prev]:h-[30px] md:[&_.swiper-button-next]:h-[44px] md:[&_.swiper-button-prev]:h-[44px] [&_.swiper-button-next]:after:text-sm [&_.swiper-button-prev]:after:text-sm md:[&_.swiper-button-next]:after:text-xl md:[&_.swiper-button-prev]:after:text-xl [&_.swiper-pagination-bullet]:bg-gray-400 [&_.swiper-pagination-bullet-active]:bg-white"
        >
          {trendingMovies.slice(0, 5).map((movie) => (
            <SwiperSlide key={movie.id}>
              <div
                className="relative h-full w-full cursor-pointer"
                onClick={() => window.location.href = `/movies/${movie.id}`}
              >
                <img
                  src={`${TMDB_IMAGE_BASE_URL}/original${movie.backdrop_path}`}
                  alt={movie.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent">
                  <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                    <div className="container max-w-screen-xl mx-auto">
                      <h2 className="mb-3 text-3xl md:text-4xl font-bold">{movie.title}</h2>
                      <p className="mb-4 max-w-lg text-base md:text-lg text-gray-200 line-clamp-2 md:line-clamp-3">{movie.overview}</p>
                      <button
                        className="absolute bottom-2 right-2 md:bottom-2 md:right-4 flex items-center gap-1 md:gap-2 rounded-lg bg-primary px-2 py-1.5 md:px-5 md:py-2.5 text-xs md:text-base font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:scale-[1.01] md:hover:scale-105 shadow-lg"
                        onClick={() => window.location.href = `/movies/${movie.id}`}
                      >
                        <svg className="h-4 w-4 md:h-5 md:w-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        Watch Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* Movies List Section */}
      <section className="container py-8 space-y-6">
        <h1 className="text-4xl font-bold">Trending This Week</h1>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {trendingMovies.map((movie) => (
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
                  <p className="text-sm text-gray-200">
                    {mounted ? new Date(movie.release_date).getFullYear() : ''}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-yellow-400">★</span>
                    <span>{movie.vote_average.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        <div className="mt-8 flex justify-center gap-2">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
