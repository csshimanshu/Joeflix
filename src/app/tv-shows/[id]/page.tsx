'use client';

import { useEffect, useState, use } from 'react';
import { Button } from '@/components/ui/button';
import { MovieCard } from '@/components/movie-card';
import { motion } from 'framer-motion';
import { VideoPlayerModal } from '@/components/video-player-modal';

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

type StreamSource = string;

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
    } else if (activeStream === 'vidsrcme') {
      setStreamUrl(`https://vidsrc.me/embed/tv?tmdb=${show.id}&season=${selectedSeason}&episode=${selectedEpisode}`);
    } else if (activeStream === 'smashystream') {
      setStreamUrl(`https://embed.smashystream.com/playere.php?tmdb=${show.id}&season=${selectedSeason}&episode=${selectedEpisode}`);
    } else if (activeStream === 'vidbinge') {
      setStreamUrl(`https://vidbinge.dev/embed/tv/${show.id}/${selectedSeason}/${selectedEpisode}`);
    } else if (activeStream === '2embed') {
      setStreamUrl(`https://www.2embed.cc/embedtv/${show.id}&s=${selectedSeason}&e=${selectedEpisode}`);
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
        className="relative min-h-[500px] md:h-[600px] w-full bg-cover bg-center flex items-end pt-24"
        style={{
          backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${show.backdrop_path})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        
        <div className="container relative z-10 pb-8 md:pb-12 w-full">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-end w-full">
            <motion.img
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              src={`${TMDB_IMAGE_BASE_URL}/w500${show.poster_path}`}
              alt={show.name}
              className="w-40 sm:w-48 md:w-64 rounded-xl shadow-2xl relative ring-1 ring-white/10 mt-4 md:mt-0 md:translate-y-16"
            />
            <motion.div 
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="space-y-4 pb-2 md:pb-8 max-w-2xl flex-1 min-w-0 w-full flex flex-col items-center md:items-start text-center md:text-left"
            >
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold break-words">{show.name}</h1>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-gray-300 text-sm md:text-base font-medium">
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
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="pb-0 md:pb-8 w-full md:w-auto"
              >
                <button
                  onClick={handlePlayClick}
                  className="w-full md:w-auto flex items-center justify-center gap-2 px-8 py-6 bg-[#00e1ff] hover:bg-[#00c8e6] text-black font-bold rounded-full transition-all transform hover:scale-105 shadow-[0_0_20px_rgba(0,225,255,0.3)]"
                >
                  <span className="mr-2 text-lg">▶</span> WATCH NOW
                </button>
              </motion.div>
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

        {/* Episode Selection */}
        <div className="container px-4 md:px-0">
          <div className="bg-secondary/50 rounded-xl p-6 ring-1 ring-white/10 backdrop-blur-sm max-w-3xl">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <span className="w-1 h-5 bg-primary rounded-full"></span>
              Select Episode
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-400 uppercase tracking-wider">Season</label>
                <select
                  value={selectedSeason}
                  onChange={handleSeasonChange}
                  className="w-full px-4 py-3 rounded-lg bg-background border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                >
                  {seasons.map((season) => (
                    <option key={season.id} value={season.season_number}>
                      Season {season.season_number}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-400 uppercase tracking-wider">Episode</label>
                <select
                  value={selectedEpisode}
                  onChange={(e) => setSelectedEpisode(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-lg bg-background border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                >
                  {episodes.map((episode) => (
                    <option key={episode.id} value={episode.episode_number}>
                      Episode {episode.episode_number}: {episode.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="mt-6 flex justify-end">
              <Button onClick={handlePlayClick} className="gap-2 px-8 py-6 rounded-full bg-primary hover:bg-primary/90 transition-transform hover:scale-105 shadow-lg">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                Play Episode {selectedEpisode}
              </Button>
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

      <VideoPlayerModal
        isOpen={isPlaying}
        onClose={() => setIsPlaying(false)}
        streamUrl={streamUrl}
        title={`${show.name} - S${selectedSeason} E${selectedEpisode}`}
        activeStream={activeStream}
        onStreamChange={(streamId) => setActiveStream(streamId as StreamSource)}
        servers={[
          { id: 'vidfast', label: 'Vidfast (HD)' },
          { id: 'vidsrc', label: 'Vidsrc' },
          { id: 'vidsrcme', label: 'Vidsrc.me' },
          { id: 'smashystream', label: 'SmashyStream' },
          { id: 'vidbinge', label: 'VidBinge' },
          { id: '2embed', label: '2embed' },
          { id: 'trailer', label: 'Trailer' }
        ]}
      />
    </motion.div>
  );
}