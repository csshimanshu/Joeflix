'use client';

import { useEffect, useState } from 'react';
import { use } from 'react';
import { Button } from '@/components/ui/button';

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

const TIMEOUT_DURATION = 10000; // 10 seconds timeout
const MAX_RETRIES = 3;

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
  const [activeStream, setActiveStream] = useState<'trailer' | 'vidfast' | 'vidsrc' | '2embed' | 'embedsu'>('vidfast');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
  const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

  const fetchWithTimeout = async (url: string, options = {}) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_DURATION);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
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
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i))); // Exponential backoff
      }
    }
  };

  useEffect(() => {
    const fetchTVShowDetails = async () => {
      try {
        setError(null);
        const response = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}?api_key=${TMDB_API_KEY}&append_to_response=season/1`
        );
        if (!response) {
          throw new Error('Failed to fetch TV show details');
        }
        const data = await response.json();
        setShow(data);

        // Fetch seasons data
        const seasonsResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}?api_key=${TMDB_API_KEY}`
        );
        if (!seasonsResponse) {
          throw new Error('Failed to fetch seasons');
        }
        const seasonsData = await seasonsResponse.json();
        setSeasons(seasonsData.seasons || []);

        // Fetch episodes for the first season
        const episodesResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}/season/1?api_key=${TMDB_API_KEY}`
        );
        if (!episodesResponse) {
          throw new Error('Failed to fetch episodes');
        }
        const episodesData = await episodesResponse.json();
        setEpisodes(episodesData.episodes || []);

        // Set up episode change handler
        const handleEpisodeChange = () => {
          const videoContainer = document.querySelector('.aspect-video');
          if (videoContainer && activeStream !== 'trailer') {
            const iframe = document.createElement('iframe');
            iframe.width = '100%';
            iframe.height = '100%';
            iframe.src = `https://vidfast.pro/tv/${showId}/${selectedSeason}/${selectedEpisode}?autoPlay=true&title=true&poster=true&nextButton=true&autoNext=true`;
            iframe.title = data.name;
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
            iframe.allowFullscreen = true;
            iframe.className = 'w-full h-full';
            videoContainer.innerHTML = '';
            videoContainer.appendChild(iframe);
          }
        };

        // Add episode change listener
        window.addEventListener('episodeChange', handleEpisodeChange);
        return () => window.removeEventListener('episodeChange', handleEpisodeChange);

        // Fetch related TV shows
        const relatedResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}/similar?api_key=${TMDB_API_KEY}`
        );
        if (!relatedResponse) {
          throw new Error('Failed to fetch related TV shows');
        }
        const relatedData: { results: TVShow[] } = relatedResponse ? await relatedResponse.json() : { results: [] };
        
        // Fetch full details for each related TV show
        const relatedShowsWithGenres = await Promise.all(
          relatedData.results.slice(0, 8).map(async (show: TVShow) => {
            try {
              const showDetailsResponse = await fetchWithRetry(
                `${TMDB_BASE_URL}/tv/${show.id}?api_key=${TMDB_API_KEY}`
              );
              if (!showDetailsResponse) {
                throw new Error('Failed to fetch show details');
              }
              return showDetailsResponse.json();
            } catch (error) {
              console.error(`Error fetching details for show ${show.id}:`, error);
              return null;
            }
          })
        );
        
        // Filter out null responses and ensure shows have genres
        const validShows = relatedShowsWithGenres
          .filter((s): s is TVShow => {
            if (!s || !show) return false;
            return (
              typeof s.id === 'number' &&
              s.id !== show.id &&
              Array.isArray(s.genres) &&
              s.genres.length > 0
            );
          });
        
        setRelatedShows(validShows);

        // Fetch TV show videos (trailers)
        const videosResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/tv/${showId}/videos?api_key=${TMDB_API_KEY}`
        );
        if (!videosResponse) {
          throw new Error('Failed to fetch TV show videos');
        }
        const videosData = videosResponse ? await videosResponse.json() : { results: [] };
        const trailer = videosData?.results?.find(
          (video: VideoResult) =>
            video.site === 'YouTube' &&
            (video.type === 'Trailer' || video.type === 'Teaser')
        ) || null;
        setTrailer(trailer);
      } catch (error) {
        console.error('Error fetching TV show details:', error);
        setError('Failed to load TV show details. Please try again later.');
      }
    };

    if (showId) {
      fetchTVShowDetails();
    }
  }, [showId]);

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
    <div className="min-h-screen">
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
              <img
                src={`${TMDB_IMAGE_BASE_URL}/w500${show.poster_path}`}
                alt={show.name}
                className="w-48 md:w-64 rounded-lg shadow-2xl relative bottom-[-2rem] hover-effect"
              />
              <div className="space-y-6 pb-4 max-w-2xl">
                <h1 className="text-4xl md:text-5xl font-bold">{show.name}</h1>
                <div className="flex flex-wrap items-center gap-4 text-gray-300 text-lg">
                  <span>{mounted ? new Date(show.first_air_date).getFullYear() : ''}</span>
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
              </div>
              <button
                onClick={() => {
                  const clearVideoContainer = (container: Element) => {
                    while (container.firstChild) {
                      container.firstChild.remove();
                    }
                  };
                  const videoContainer = document.querySelector('.aspect-video');
                  if (videoContainer) {
                    const iframe = document.createElement('iframe');
                    iframe.width = '100%';
                    iframe.height = '100%';
                    iframe.src = `https://vidfast.pro/tv/${show.id}/${selectedSeason}/${selectedEpisode}?autoPlay=true&title=true&poster=true&nextButton=true&autoNext=true`;
                    iframe.title = show.name;
                    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                    iframe.allowFullscreen = true;
                    iframe.className = 'w-full h-full';
                    
                    videoContainer.innerHTML = '';
                    videoContainer.appendChild(iframe);
                    videoContainer.scrollIntoView({ 
                      behavior: 'smooth',
                      block: 'center'
                    });
                  }
                }}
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
              </button>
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
        <div className="space-y-8">
          <h2 className="text-3xl font-bold">Watch Now</h2>
          <div className="grid grid-cols-1 gap-8">
            {/* Trailer Player */}
            <div className="w-full max-w-5xl mx-auto bg-secondary rounded-lg overflow-hidden card-shadow">
              {trailer && isPlaying ? (
                <div className="aspect-video">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1`}
                    title="TV Show Trailer"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              ) : (
                <div
                  className="aspect-video bg-cover bg-center relative group cursor-pointer hover-effect"
                  style={{
                    backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${show.backdrop_path})`,
                  }}
                  onClick={() => {
                    setIsPlaying(true);
                    setActiveStream('vidfast');
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://vidfast.pro/tv/${show.id}/${selectedSeason}/${selectedEpisode}?autoPlay=true&title=true&poster=true&nextButton=true&autoNext=true`;
                      iframe.title = show.name;
                      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                      iframe.allowFullscreen = true;
                      iframe.className = 'w-full h-full';
                      videoContainer.innerHTML = '';
                      videoContainer.appendChild(iframe);
                      videoContainer.scrollIntoView({ 
                        behavior: 'smooth',
                        block: 'center'
                      });
                    }
                  }}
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
                <Button 
                  className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${activeStream === 'trailer' ? 'bg-red-600 text-primary-foreground ring-2 ring-red-600 ring-offset-2 ring-offset-background hover:bg-red-700 scale-105' : 'hover:bg-red-600/90 hover:text-primary-foreground'}`}
                  variant={activeStream === 'trailer' ? 'default' : 'outline'}
                  onClick={() => {
                    setActiveStream('trailer');
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      // Safely clear the video container
                      while (videoContainer.firstChild) {
                        videoContainer.removeChild(videoContainer.firstChild);
                      }

                      if (trailer) {
                        const iframe = document.createElement('iframe');
                        iframe.width = '100%';
                        iframe.height = '100%';
                        iframe.src = `https://www.youtube.com/embed/${trailer.key}?autoplay=1`;
                        iframe.title = show.name;
                        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                        iframe.allowFullscreen = true;
                        iframe.className = 'w-full h-full';
                        videoContainer.appendChild(iframe);
                      } else {
                        const message = document.createElement('div');
                        message.className = 'w-full h-full flex items-center justify-center bg-secondary text-secondary-foreground';
                        message.textContent = 'No trailer available';
                        videoContainer.appendChild(message);
                      }
                      videoContainer.scrollIntoView({ 
                        behavior: 'smooth',
                        block: 'center'
                      });
                    }
                  }}
                >
                  Trailer
                </Button>
                <Button 
                  className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${activeStream === 'vidfast' ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-lg' : 'hover:bg-primary/90'}`}
                  variant={activeStream === 'vidfast' ? 'default' : 'outline'}
                  onClick={() => {
                    setActiveStream('vidfast');
                    setIsPlaying(false);
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      videoContainer.innerHTML = '';
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://vidfast.pro/tv/${show.id}/${selectedSeason}/${selectedEpisode}?autoPlay=true&title=true&poster=true&nextButton=true&autoNext=true`;
                      iframe.title = show.name;
                      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                      iframe.allowFullscreen = true;
                      iframe.className = 'w-full h-full';
                      videoContainer.appendChild(iframe);
                      videoContainer.scrollIntoView({ 
                        behavior: 'smooth',
                        block: 'center'
                      });
                    }
                  }}
                >
                  Vidfast
                </Button>
                <Button 
                  className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${activeStream === 'embedsu' ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-lg' : 'hover:bg-primary/90'}`}
                  variant={activeStream === 'embedsu' ? 'default' : 'outline'}
                  onClick={() => {
                    setActiveStream('embedsu');
                    setIsPlaying(false);
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      videoContainer.innerHTML = '';
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://embed.su/embed/tv/${show.id}/${selectedSeason}/${selectedEpisode}`;
                      iframe.title = show.name;
                      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                      iframe.allowFullscreen = true;
                      iframe.className = 'w-full h-full';
                      videoContainer.appendChild(iframe);
                      videoContainer.scrollIntoView({ 
                        behavior: 'smooth',
                        block: 'center'
                      });
                    }
                  }}
                >
                  Embed.su
                </Button>
                <Button 
                  className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${activeStream === 'vidsrc' ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-lg' : 'hover:bg-primary/90'}`}
                  variant={activeStream === 'vidsrc' ? 'default' : 'outline'}
                  onClick={() => {
                    setActiveStream('vidsrc');
                    setIsPlaying(false);
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      videoContainer.innerHTML = '';
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://vidsrc.to/embed/tv/${show.id}/${selectedSeason}/${selectedEpisode}`;
                      iframe.title = show.name;
                      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                      iframe.allowFullscreen = true;
                      iframe.className = 'w-full h-full';
                      videoContainer.appendChild(iframe);
                      videoContainer.scrollIntoView({ 
                        behavior: 'smooth',
                        block: 'center'
                      });
                    }
                  }}
                >
                  Vidsrc
                </Button>
                <Button 
                  className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${activeStream === '2embed' ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-lg' : 'hover:bg-primary/90'}`}
                  variant={activeStream === '2embed' ? 'default' : 'outline'}
                  onClick={() => {
                    setActiveStream('2embed');
                    setIsPlaying(false);
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      videoContainer.innerHTML = '';
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://www.2embed.stream/embed/tv/${show.id}/${selectedSeason}/${selectedEpisode}`;
                      iframe.title = show.name;
                      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                      iframe.allowFullscreen = true;
                      iframe.className = 'w-full h-full';
                      videoContainer.appendChild(iframe);
                      videoContainer.scrollIntoView({ 
                        behavior: 'smooth',
                        block: 'center'
                      });
                    }
                  }}
                >
                  2embed
                </Button>
              </div>

              {/* Season and Episode Selection */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Season</label>
                  <select
                    value={selectedSeason}
                    onChange={(e) => {
                      const newSeason = Number(e.target.value);
                      setSelectedSeason(newSeason);
                      // Fetch episodes for the selected season
                      const fetchEpisodes = async () => {
                        try {
                          const episodesResponse = await fetchWithRetry(
                            `${TMDB_BASE_URL}/tv/${showId}/season/${newSeason}?api_key=${TMDB_API_KEY}`
                          );
                          if (!episodesResponse) {
                            throw new Error('Failed to fetch episodes');
                          }
                          const episodesData = await episodesResponse.json();
                          setEpisodes(episodesData.episodes || []);
                          setSelectedEpisode(1); // Reset episode selection
                        } catch (error) {
                          console.error('Error fetching episodes:', error);
                        }
                      };
                      fetchEpisodes();
                    }}
                    className="w-full px-4 py-2 rounded-md bg-secondary text-secondary-foreground"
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
                    className="w-full px-4 py-2 rounded-md bg-secondary text-secondary-foreground"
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
        <div className="space-y-8">
          <h2 className="text-3xl font-bold">Related Shows</h2>
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4">
              {show.genres.slice(0, 2).map((genre) => (
                <div key={genre.id} className="space-y-4">
                  <h3 className="text-xl font-semibold">{genre.name}</h3>
                  <div className="flex gap-4">
                    {relatedShows
                      .filter((s: TVShow) => 
                        s.genres && Array.isArray(s.genres) && 
                        s.genres.some((g: { id: number }) => g.id === genre.id) && 
                        s.id !== show.id
                      )
                      .slice(0, 4)
                      .map((relatedShow: TVShow) => (
                      <div
                        key={relatedShow.id}
                        className="w-48 group relative overflow-hidden rounded-lg card-shadow cursor-pointer flex-shrink-0"
                        onClick={() => window.location.href = `/tv-shows/${relatedShow.id}`}
                      >
                        <img
                          src={`${TMDB_IMAGE_BASE_URL}/w500${relatedShow.poster_path}`}
                          alt={relatedShow.name}
                          className="w-full aspect-[2/3] object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                          <div className="absolute bottom-0 p-3 space-y-1">
                            <h4 className="font-bold text-sm">{relatedShow.name}</h4>
                            <p className="text-xs text-gray-300">
                              {new Date(relatedShow.first_air_date).getFullYear()}
                            </p>
                            <div className="flex items-center gap-1">
                              <span className="text-yellow-400 text-xs">★</span>
                              <span className="text-xs">{relatedShow.vote_average.toFixed(1)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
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