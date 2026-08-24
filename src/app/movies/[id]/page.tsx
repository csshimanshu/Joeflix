'use client';

import { use, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { MovieCard } from '@/components/movie-card';

const TIMEOUT_DURATION = 5000;
const MAX_RETRIES = 3;

type Movie = {
  id: number;
  title: string;
  overview: string;
  backdrop_path: string;
  poster_path: string;
  release_date: string;
  runtime: number;
  vote_average: number;
  genres: Array<{ id: number; name: string }>;
  name?: string;
  first_air_date?: string;
};

type VideoResult = {
  key: string;
  site: string;
  type: string;
};

const fetchWithTimeout = async (url: string, options = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_DURATION);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeoutId);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
};

const fetchWithRetry = async (url: string, retries = MAX_RETRIES) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await fetchWithTimeout(url);
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
    }
  }
};

export default function MovieDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const movieId = resolvedParams.id;
  
  const [movie, setMovie] = useState<Movie | null>(null);
  const [relatedMovies, setRelatedMovies] = useState<Movie[]>([]);
  const [trailer, setTrailer] = useState<VideoResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeStream, setActiveStream] = useState<'trailer' | 'vidfast' | 'vidsrc' | '2embed' | 'embedsu'>('vidfast');
  const [isPlaying, setIsPlaying] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
  const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

  useEffect(() => {
    const fetchMovieDetails = async () => {
      try {
        setError(null);
        const response = await fetchWithRetry(
          `${TMDB_BASE_URL}/movie/${movieId}?api_key=${TMDB_API_KEY}`
        );
        if (!response) {
          throw new Error('Failed to fetch movie details');
        }
        const data = await response.json();
        setMovie(data);
        setActiveStream('vidfast');
        setIsPlaying(false);

        // Fetch related movies directly without N+1 requests
        const relatedResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/movie/${movieId}/similar?api_key=${TMDB_API_KEY}`
        );
        if (relatedResponse) {
          const relatedData = await relatedResponse.json();
          setRelatedMovies(relatedData.results || []);
        }

        const videosResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/movie/${movieId}/videos?api_key=${TMDB_API_KEY}`
        );
        if (videosResponse) {
          const videosData = await videosResponse.json();
          const trailer = videosData.results.find(
            (video: VideoResult) =>
              video.site === 'YouTube' &&
              (video.type === 'Trailer' || video.type === 'Teaser')
          );
          setTrailer(trailer || null);
        }
      } catch (error) {
        console.error('Error fetching movie details:', error);
        setError('Failed to load movie details. Please try again later.');
      }
    };

    if (movieId) {
      fetchMovieDetails();
    }
  }, [movieId, TMDB_API_KEY]);

  if (error) {
    return (
      <div className="container py-8 text-center">
        <div className="p-4 bg-red-500/10 rounded-lg">
          <p className="text-red-500">{error}</p>
          <Button
            className="mt-4"
            onClick={() => window.location.reload()}
            variant="outline"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (!mounted || !movie) {
    return (
      <div className="container py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-[400px] bg-secondary rounded-lg" />
          <div className="h-8 w-1/3 bg-secondary rounded" />
          <div className="h-4 w-2/3 bg-secondary rounded" />
        </div>
      </div>
    );
  }

  const getStreamUrl = () => {
    switch (activeStream) {
      case 'trailer':
        return trailer ? `https://www.youtube.com/embed/${trailer.key}?autoplay=1` : '';
      case 'vidfast':
        return `https://vidfast.pro/movie/${movie.id}?autoPlay=true&title=true&poster=true`;
      case 'vidsrc':
        return `https://vidsrc.to/embed/movie/${movie.id}`;
      case '2embed':
        return `https://www.2embed.cc/embed/${movie.id}`;
      case 'embedsu':
        return `https://embed.su/embed/movie/${movie.id}`;
      default:
        return '';
    }
  };

  const streamUrl = getStreamUrl();

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-[#0f1115] text-white pb-10"
    >
      {/* Hero Section */}
      <div
        className="relative h-[400px] md:h-[500px] bg-cover bg-center"
        style={{
          backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${movie.backdrop_path})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f1115] via-[#0f1115]/80 to-transparent" />

        <div className="container relative h-full flex items-end pb-8">
          <div className="flex flex-col md:flex-row gap-8 items-start md:items-end w-full">
            <motion.img
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              src={`${TMDB_IMAGE_BASE_URL}/w500${movie.poster_path}`}
              alt={movie.title}
              className="hidden md:block w-48 md:w-64 rounded-xl shadow-2xl relative translate-y-16 ring-1 ring-white/10"
            />
            <div className="space-y-4 pb-4 md:pb-8 flex-1">
              <motion.h1 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-4xl md:text-5xl font-bold text-white drop-shadow-md"
              >
                {movie.title}
              </motion.h1>
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="flex flex-wrap items-center gap-3 text-gray-300 text-sm md:text-base font-medium"
              >
                <span>{movie.release_date ? new Date(movie.release_date).getFullYear() : 'NR'}</span>
                <span>•</span>
                <span>{movie.runtime} min</span>
                <span>•</span>
                <div className="flex items-center gap-1.5 text-[#00e1ff]">
                  <span>★</span>
                  <span>{movie.vote_average ? movie.vote_average.toFixed(1) : 'NR'}</span>
                </div>
              </motion.div>
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="flex flex-wrap gap-2 pt-2"
              >
                {movie.genres?.map((genre) => (
                  <span
                    key={genre.id}
                    className="px-3 py-1 rounded-md bg-white/10 text-xs font-medium backdrop-blur-sm ring-1 ring-white/20"
                  >
                    {genre.name}
                  </span>
                ))}
              </motion.div>
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 }}
              className="pb-4 md:pb-8"
            >
              <Button
                onClick={() => {
                  setActiveStream('vidfast');
                  setIsPlaying(true);
                  const player = document.getElementById('video-player');
                  if (player) {
                    player.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                className="w-full md:w-auto px-8 py-6 bg-[#00e1ff] hover:bg-[#00c8e6] text-black font-bold rounded-full transition-all transform hover:scale-105 shadow-[0_0_20px_rgba(0,225,255,0.3)]"
              >
                <span className="mr-2 text-lg">▶</span> WATCH NOW
              </Button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="container mt-8 md:mt-24 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column (Video Player + Tabs + Overview) */}
          <div className="lg:col-span-2 space-y-8">
            <div id="video-player" className="space-y-4">
              <div className="w-full bg-black/50 rounded-xl overflow-hidden ring-1 ring-white/10 shadow-2xl">
                <div className="aspect-video relative">
                  {!isPlaying ? (
                    <div
                      className="absolute inset-0 bg-cover bg-center cursor-pointer group"
                      style={{
                        backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${movie.backdrop_path})`,
                      }}
                      onClick={() => setIsPlaying(true)}
                    >
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center group-hover:bg-black/50 transition-colors">
                        <motion.div 
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          className="w-20 h-20 rounded-full bg-[#00e1ff] flex items-center justify-center text-black shadow-[0_0_30px_rgba(0,225,255,0.5)]"
                        >
                          <svg className="w-10 h-10 ml-1" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </motion.div>
                      </div>
                    </div>
                  ) : streamUrl ? (
                    <iframe
                      key={streamUrl}
                      src={streamUrl}
                      title={movie.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full absolute inset-0 border-0"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-gray-400">
                      Stream source not available
                    </div>
                  )}
                </div>
              </div>

              {/* Server Tabs */}
              <div className="flex flex-wrap gap-2 p-4 bg-white/5 rounded-xl backdrop-blur-sm ring-1 ring-white/10">
                <div className="w-full text-sm font-medium text-gray-400 mb-2 px-1 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                  Select Server
                </div>
                {[
                  { id: 'vidfast', label: 'Vidfast (HD)' },
                  { id: 'embedsu', label: 'Embed.su' },
                  { id: 'vidsrc', label: 'Vidsrc' },
                  { id: '2embed', label: '2embed' },
                  { id: 'trailer', label: 'Trailer' }
                ].map((tab) => (
                  <Button
                    key={tab.id}
                    variant={activeStream === tab.id ? 'default' : 'ghost'}
                    onClick={() => {
                      setActiveStream(tab.id as 'trailer' | 'vidfast' | 'vidsrc' | '2embed' | 'embedsu');
                      setIsPlaying(true);
                    }}
                    className={`rounded-full px-5 transition-all ${
                      activeStream === tab.id 
                        ? (tab.id === 'trailer' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-[#00e1ff] hover:bg-[#00c8e6] text-black font-semibold')
                        : 'bg-white/5 hover:bg-white/10 text-gray-300'
                    }`}
                  >
                    {tab.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Overview */}
            <div className="bg-white/5 rounded-xl p-6 ring-1 ring-white/10 backdrop-blur-sm">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-[#00e1ff] rounded-full"></span>
                Storyline
              </h2>
              <p className="text-gray-300 leading-relaxed text-lg">
                {movie.overview}
              </p>
            </div>
          </div>

          {/* Right Column (More like this Sidebar) */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <span className="w-1 h-5 bg-[#00e1ff] rounded-full"></span>
              More Like This
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {relatedMovies.slice(0, 6).map((rm, i) => (
                <motion.div
                  key={rm.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * i }}
                >
                  <MovieCard
                    id={rm.id}
                    title={rm.title || rm.name || ''}
                    posterPath={rm.poster_path}
                    rating={rm.vote_average || 0}
                    releaseDate={rm.release_date || rm.first_air_date}
                    type="movie"
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* For You Section */}
        {relatedMovies.length > 6 && (
          <div className="space-y-6 pt-8 border-t border-white/10">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <span className="w-1 h-6 bg-[#00e1ff] rounded-full"></span>
              Recommended For You
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {relatedMovies.slice(6, 18).map((rm, i) => (
                <motion.div
                  key={rm.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.05 * i }}
                >
                  <MovieCard
                    id={rm.id}
                    title={rm.title || rm.name || ''}
                    posterPath={rm.poster_path}
                    rating={rm.vote_average || 0}
                    releaseDate={rm.release_date || rm.first_air_date}
                    type="movie"
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}