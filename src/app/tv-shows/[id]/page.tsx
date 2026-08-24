'use client';

import { useEffect, useState, use } from 'react';
import { Button } from '@/components/ui/button';
import { MovieCard } from '@/components/movie-card';
import { motion } from 'framer-motion';

interface TVShow {
  id: number;
  name: string;
  overview: string;
  backdrop_path: string;
  poster_path: string;
  first_air_date: string;
  vote_average: number;
  episode_run_time: number[];
  genres: { id: number; name: string }[];
}

interface VideoResult {
  key: string;
  site: string;
  type: string;
}

interface Season {
  id: number;
  season_number: number;
  episode_count: number;
}

interface Episode {
  id: number;
  name: string;
  episode_number: number;
  overview: string;
}

const TIMEOUT_DURATION = 10000;
const MAX_RETRIES = 3;

type StreamSource = 'trailer' | 'vidfast' | 'vidsrc' | '2embed' | 'embedsu';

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

export default function TVShowDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const showId = resolvedParams.id;
  
  const [show, setShow] = useState<TVShow | null>(null);
  const [relatedShows, setRelatedShows] = useState<TVShow[]>([]);
  const [trailer, setTrailer] = useState<VideoResult | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [activeStream, setActiveStream] = useState<StreamSource>('vidfast');
  const [streamUrl, setStreamUrl] = useState('');
  const [mounted, setMounted] = useState(false);

  const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
  const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchTVShowDetails = async () => {
      try {
        setError(null);
        
        // Fetch show details
        const response = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}?api_key=${TMDB_API_KEY}&append_to_response=season/1`
        );
        if (!response) throw new Error('Failed to fetch TV show details');
        const data = await response.json();
        setShow(data);

        // Fetch seasons data
        const seasonsResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}?api_key=${TMDB_API_KEY}`
        );
        if (seasonsResponse) {
          const seasonsData = await seasonsResponse.json();
          setSeasons(seasonsData.seasons || []);
        }

        // Fetch episodes for the first season
        const episodesResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}/season/1?api_key=${TMDB_API_KEY}`
        );
        if (episodesResponse) {
          const episodesData = await episodesResponse.json();
          setEpisodes(episodesData.episodes || []);
        }

        // Fetch related TV shows
        const relatedResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}/similar?api_key=${TMDB_API_KEY}`
        );
        if (relatedResponse) {
          const relatedData = await relatedResponse.json();
          const relatedShowsWithGenres = await Promise.all(
            (relatedData.results || []).slice(0, 8).map(async (relatedItem: TVShow) => {
              try {
                const showDetailsResponse = await fetchWithRetry(
                  `${TMDB_BASE_URL}/tv/${relatedItem.id}?api_key=${TMDB_API_KEY}`
                );
                return showDetailsResponse ? showDetailsResponse.json() : null;
              } catch (err) {
                console.error(`Error fetching details for show ${relatedItem.id}:`, err);
                return null;
              }
            })
          );
          
          const validShows = relatedShowsWithGenres.filter((s): s is TVShow => {
            return !!s && typeof s.id === 'number' && s.id !== data.id && Array.isArray(s.genres) && s.genres.length > 0;
          });
          setRelatedShows(validShows);
        }

        // Fetch trailers
        const videosResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}/videos?api_key=${TMDB_API_KEY}`
        );
        if (videosResponse) {
          const videosData = await videosResponse.json();
          const foundTrailer = videosData?.results?.find(
            (video: VideoResult) => video.site === 'YouTube' && (video.type === 'Trailer' || video.type === 'Teaser')
          );
          setTrailer(foundTrailer || null);
        }
      } catch (error) {
        console.error('Error fetching TV show details:', error);
        setError('Failed to load TV show details. Please try again later.');
      }
    };

    if (showId) {
      fetchTVShowDetails();
    }
  }, [showId, TMDB_API_KEY]);

  useEffect(() => {
    if (!show) return;
    
    if (activeStream === 'trailer' && trailer) {
      setStreamUrl(`https://www.youtube.com/embed/${trailer.key}?autoplay=1`);
    } else if (activeStream === 'vidfast') {
      setStreamUrl(`https://vidfast.pro/tv/${show.id}/${selectedSeason}/${selectedEpisode}?autoPlay=true&title=true&poster=true&nextButton=true&autoNext=true`);
    } else if (activeStream === 'vidsrc') {
      setStreamUrl(`https://vidsrc.to/embed/tv/${show.id}/${selectedSeason}/${selectedEpisode}`);
    } else if (activeStream === '2embed') {
      setStreamUrl(`https://www.2embed.stream/embed/tv/${show.id}/${selectedSeason}/${selectedEpisode}`);
    } else if (activeStream === 'embedsu') {
      setStreamUrl(`https://embed.su/embed/tv/${show.id}/${selectedSeason}/${selectedEpisode}`);
    } else {
      setStreamUrl('');
    }
  }, [activeStream, selectedSeason, selectedEpisode, show, trailer]);

  const handleSeasonChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSeason = Number(e.target.value);
    setSelectedSeason(newSeason);
    
    try {
      const episodesResponse = await fetchWithRetry(
        `${TMDB_BASE_URL}/tv/${showId}/season/${newSeason}?api_key=${TMDB_API_KEY}`
      );
      if (episodesResponse) {
        const episodesData = await episodesResponse.json();
        setEpisodes(episodesData.episodes || []);
        setSelectedEpisode(1);
      }
    } catch (error) {
      console.error('Error fetching episodes:', error);
    }
  };

  const handlePlayClick = () => {
    setIsPlaying(true);
    setActiveStream('vidfast');
    document.getElementById('video-player-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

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

  if (!mounted || !show) {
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

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen"
    >
      {/* Hero Section */}
      <div
        className="relative h-[400px] bg-cover bg-center"
        style={{
          backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${show.backdrop_path})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        <div className="absolute bottom-0 p-8 space-y-4 w-full">
          <div className="container relative h-full flex items-end pb-8">
            <div className="flex flex-col md:flex-row gap-8 items-start md:items-end relative w-full">
              <motion.img
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                src={`${TMDB_IMAGE_BASE_URL}/w500${show.poster_path}`}
                alt={show.name}
                className="w-48 md:w-64 rounded-lg shadow-2xl relative bottom-[-2rem] hover-effect"
              />
              <motion.div 
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="space-y-6 pb-4 max-w-2xl"
              >
                <h1 className="text-4xl md:text-5xl font-bold">{show.name}</h1>
                <div className="flex flex-wrap items-center gap-4 text-gray-300 text-lg">
                  <span>{new Date(show.first_air_date).getFullYear()}</span>
                  <span>•</span>
                  <span>{show.episode_run_time[0] || 'N/A'} min</span>
                  <span>•</span>
                  <div className="flex items-center gap-2">
                    <span className="text-yellow-400 text-xl">★</span>
                    <span>{show.vote_average.toFixed(1)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  {show.genres.map((genre) => (
                    <span
                      key={genre.id}
                      className="px-4 py-1.5 rounded-full bg-primary/20 text-sm font-medium hover:bg-primary/30 transition-colors"
                    >
                      {genre.name}
                    </span>
                  ))}
                </div>
              </motion.div>
              <motion.button
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={handlePlayClick}
                className="md:absolute md:bottom-0 md:right-0 mt-4 md:mt-0 w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-primary rounded-lg hover:bg-primary/90 transition-all transform hover:scale-105 shadow-lg"
              >
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
                <span>Watch Now</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="container py-15 space-y-12">
        {/* Overview */}
        <div className="container py-6 md:py-10 space-y-3 md:space-y-4 px-4 md:px-0">
          <h2 className="text-2xl md:text-3xl font-bold">Overview</h2>
          <p className="text-gray-300 text-base md:text-lg leading-relaxed">
            {show.overview}
          </p>
        </div>

        {/* Video Player Section */}
        <div id="video-player-section" className="space-y-8">
          <h2 className="text-3xl font-bold">Watch Now</h2>
          <div className="grid grid-cols-1 gap-8">
            {/* Player Container */}
            <div className="w-full max-w-5xl mx-auto bg-secondary rounded-lg overflow-hidden card-shadow">
              {isPlaying ? (
                <div className="aspect-video bg-black flex items-center justify-center">
                  {streamUrl ? (
                    <iframe
                      width="100%"
                      height="100%"
                      src={streamUrl}
                      title="TV Show Player"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  ) : (
                    <div className="text-muted-foreground">Source not available</div>
                  )}
                </div>
              ) : (
                <div
                  className="aspect-video bg-cover bg-center relative group cursor-pointer hover-effect"
                  style={{
                    backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${show.backdrop_path})`,
                  }}
                  onClick={handlePlayClick}
                >
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center group-hover:bg-black/60 transition-colors">
                    <div 
                      className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center transform group-hover:scale-110 transition-transform"
                    >
                      <svg
                        className="w-10 h-10 text-white"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Streaming Options */}
            <div className="w-full max-w-5xl mx-auto">
              <div className="flex flex-wrap justify-center gap-1 md:gap-2">
                {[
                  { id: 'trailer', label: 'Trailer', variant: 'red' },
                  { id: 'vidfast', label: 'Vidfast', variant: 'primary' },
                  { id: 'vidsrc', label: 'Vidsrc', variant: 'primary' },
                  { id: '2embed', label: '2embed', variant: 'primary' },
                  { id: 'embedsu', label: 'Embed.su', variant: 'primary' }
                ].map((stream) => (
                  <Button 
                    key={stream.id}
                    className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${
                      activeStream === stream.id 
                        ? stream.variant === 'red'
                          ? 'bg-red-600 text-primary-foreground ring-2 ring-red-600 ring-offset-2 ring-offset-background hover:bg-red-700 scale-105'
                          : 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-lg'
                        : stream.variant === 'red'
                          ? 'hover:bg-red-600/90 hover:text-primary-foreground'
                          : 'hover:bg-primary/90'
                    }`}
                    variant={activeStream === stream.id ? 'default' : 'outline'}
                    onClick={() => {
                      setActiveStream(stream.id as StreamSource);
                      setIsPlaying(true);
                      document.getElementById('video-player-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                  >
                    {stream.label}
                  </Button>
                ))}
              </div>

              {/* Season and Episode Selection */}
              <div className="grid grid-cols-2 gap-4 mt-8">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Season</label>
                  <select
                    value={selectedSeason}
                    onChange={handleSeasonChange}
                    className="w-full px-4 py-2 rounded-md bg-secondary text-secondary-foreground border-none outline-none ring-2 ring-transparent focus:ring-primary transition-all"
                  >
                    {seasons.map((season) => (
                      <option key={season.id} value={season.season_number}>
                        Season {season.season_number}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Episode</label>
                  <select
                    value={selectedEpisode}
                    onChange={(e) => setSelectedEpisode(Number(e.target.value))}
                    className="w-full px-4 py-2 rounded-md bg-secondary text-secondary-foreground border-none outline-none ring-2 ring-transparent focus:ring-primary transition-all"
                  >
                    {episodes.map((episode) => (
                      <option key={episode.id} value={episode.episode_number}>
                        Episode {episode.episode_number}: {episode.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Shows */}
        {relatedShows.length > 0 && (
          <div className="space-y-8">
            <h2 className="text-3xl font-bold">Related Shows</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {relatedShows.slice(0, 6).map((relatedShow) => (
                <motion.div
                  key={relatedShow.id}
                  whileHover={{ y: -5 }}
                  transition={{ duration: 0.2 }}
                >
                  <MovieCard
                    id={relatedShow.id}
                    title={relatedShow.name}
                    posterPath={relatedShow.poster_path}
                    rating={relatedShow.vote_average}
                    releaseDate={relatedShow.first_air_date}
                    type="tv"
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