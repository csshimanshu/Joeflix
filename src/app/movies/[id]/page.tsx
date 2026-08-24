'use client';

import { use } from 'react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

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
};

type VideoResult = {
  key: string;
  site: string;
  type: string;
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
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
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

        // Set default stream to Vidfast
        setActiveStream('vidfast');
        setIsPlaying(false);

        // Fetch related movies with genre information
        const relatedResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/movie/${movieId}/similar?api_key=${TMDB_API_KEY}&append_to_response=details`
        );
        if (!relatedResponse) {
          throw new Error('Failed to fetch related movies');
        }
        const relatedData = await relatedResponse.json();
        
        // Fetch full details for each related movie to get genre information
        const relatedMoviesWithGenres = await Promise.all(
          relatedData.results.slice(0, 8).map(async (movie: Movie) => {
            const movieDetailsResponse = await fetchWithRetry(
              `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}`
            );
            return movieDetailsResponse ? movieDetailsResponse.json() : null;
          })
        );
        
        setRelatedMovies(relatedMoviesWithGenres.filter(Boolean));

        // Fetch movie videos (trailers)
        const videosResponse = await fetchWithRetry(
          `${TMDB_BASE_URL}/movie/${movieId}/videos?api_key=${TMDB_API_KEY}`
        );
        if (!videosResponse) {
          throw new Error('Failed to fetch movie videos');
        }
        const videosData = await videosResponse.json();
        const trailer = videosData.results.find(
          (video: VideoResult) =>
            video.site === 'YouTube' &&
            (video.type === 'Trailer' || video.type === 'Teaser')
        );
        setTrailer(trailer || null);
      } catch (error) {
        console.error('Error fetching movie details:', error);
        setError('Failed to load movie details. Please try again later.');
      }
    };

    if (movieId) {
      fetchMovieDetails();
    }
  }, [movieId]);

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

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div
        className="relative h-[400px] bg-cover bg-center"
        style={{
          backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${movie.backdrop_path})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />

        <div className="container relative h-full flex items-end pb-8">
          <div className="flex flex-col md:flex-row gap-8 items-start md:items-end relative w-full">
            <img
              src={`${TMDB_IMAGE_BASE_URL}/w500${movie.poster_path}`}
              alt={movie.title}
              className="w-48 md:w-64 rounded-lg shadow-2xl relative bottom-[-2rem] hover-effect"
            />
            <div className="space-y-6 pb-4 max-w-2xl">
              <h1 className="text-4xl md:text-5xl font-bold">{movie.title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-gray-300 text-lg">
                <span>{mounted ? new Date(movie.release_date).getFullYear() : ''}</span>
                <span>•</span>
                <span>{movie.runtime} min</span>
                <span>•</span>
                <div className="flex items-center gap-2">
                  <span className="text-yellow-400 text-xl">★</span>
                  <span>{movie.vote_average.toFixed(1)}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {movie.genres.map((genre) => (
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
                setActiveStream('vidfast');
                const videoContainer = document.querySelector('.aspect-video');
                if (videoContainer) {
                  // Create and set up the Vidfast iframe
                  const iframe = document.createElement('iframe');
                  iframe.width = '100%';
                  iframe.height = '100%';
                  iframe.src = `https://vidfast.pro/movie/${movie.id}?autoPlay=true&title=true&poster=true`;
                  iframe.title = movie.title;
                  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                  iframe.allowFullscreen = true;
                  iframe.className = 'w-full h-full';
                  
                  // Replace existing content with the new iframe
                  videoContainer.innerHTML = '';
                  videoContainer.appendChild(iframe);
                  
                  // Scroll the video player into view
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

      {/* Content Section */}
      <div className="container py-15 space-y-12">
        {/* Overview */}
        <div className="container py-6 md:py-10 space-y-3 md:space-y-4 px-4 md:px-0">
          <h2 className="text-2xl md:text-3xl font-bold">Overview</h2>
          <p className="text-gray-300 text-base md:text-lg leading-relaxed">
            {movie.overview}
          </p>
        </div>

        {/* Video Player Section */}
        <div className="space-y-8">
          <h2 className="text-3xl font-bold">Watch Now</h2>
          <div className="grid grid-cols-1 gap-8">
            {/* Trailer Player */}
            <div className="w-full max-w-5xl mx-auto bg-secondary rounded-lg overflow-hidden card-shadow">
              <div className="aspect-video">
                {activeStream === 'trailer' ? (
                  trailer && isPlaying ? (
                    <iframe
                      width="100%"
                      height="100%"
                      src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1`}
                      title="Movie Trailer"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  ) : (
                    <div
                      className="w-full h-full bg-cover bg-center relative group cursor-pointer hover-effect"
                      style={{
                        backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${movie.backdrop_path})`,
                      }}
                      onClick={() => {
                        if (activeStream === 'trailer' && trailer) {
                          setIsPlaying(true);
                          const videoContainer = document.querySelector('.aspect-video');
                          if (videoContainer) {
                            const iframe = document.createElement('iframe');
                            iframe.width = '100%';
                            iframe.height = '100%';
                            iframe.src = `https://www.youtube.com/embed/${trailer.key}?autoplay=1`;
                            iframe.title = movie.title;
                            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                            iframe.allowFullscreen = true;
                            iframe.className = 'w-full h-full';
                            videoContainer.innerHTML = '';
                            videoContainer.appendChild(iframe);
                          }
                        } else {
                          // Handle streaming sources
                          const videoContainer = document.querySelector('.aspect-video');
                          if (videoContainer) {
                            const iframe = document.createElement('iframe');
                            iframe.width = '100%';
                            iframe.height = '100%';
                            
                            // Set source based on active stream
                            switch(activeStream) {
                              case 'vidfast':
                                iframe.src = `https://vidfast.pro/movie/${movie.id}?autoPlay=true&title=true&poster=true`;
                                break;
                              case 'vidsrc':
                                iframe.src = `https://vidsrc.to/embed/movie/${movie.id}`;
                                break;
                              case '2embed':
                                iframe.src = `https://www.2embed.cc/embed/${movie.id}`;
                                break;
                              case 'embedsu':
                                iframe.src = `https://embed.su/embed/movie/${movie.id}`;
                                break;
                            }
                            
                            iframe.title = movie.title;
                            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                            iframe.allowFullscreen = true;
                            iframe.className = 'w-full h-full';
                            videoContainer.innerHTML = '';
                            videoContainer.appendChild(iframe);
                          }
                        }
                      }}
                    >
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center group-hover:bg-black/60 transition-colors">
                        <div 
                          className="w-20 h-20 rounded-full bg-primary/90 flex items-center justify-center transform group-hover:scale-110 transition-transform cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsPlaying(true);
                            const videoContainer = document.querySelector('.aspect-video');
                            if (videoContainer && trailer) {
                              const iframe = document.createElement('iframe');
                              iframe.width = '100%';
                              iframe.height = '100%';
                              iframe.src = `https://www.youtube.com/embed/${trailer.key}?autoplay=1`;
                              iframe.title = movie.title;
                              iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                              iframe.allowFullscreen = true;
                              iframe.className = 'w-full h-full';
                              videoContainer.innerHTML = '';
                              videoContainer.appendChild(iframe);
                            }
                          }}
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
                  )
                ) : (
                  <div
                    className="w-full h-full bg-cover bg-center relative group cursor-pointer hover-effect"
                    style={{
                      backgroundImage: `url(${TMDB_IMAGE_BASE_URL}/original${movie.backdrop_path})`,
                    }}
                    onClick={() => {
                      if (activeStream === 'trailer' && trailer) {
                        setIsPlaying(true);
                        const videoContainer = document.querySelector('.aspect-video');
                        if (videoContainer) {
                          const iframe = document.createElement('iframe');
                          iframe.width = '100%';
                          iframe.height = '100%';
                          iframe.src = `https://www.youtube.com/embed/${trailer.key}?autoplay=1`;
                          iframe.title = movie.title;
                          iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                          iframe.allowFullscreen = true;
                          iframe.className = 'w-full h-full';
                          videoContainer.innerHTML = '';
                          videoContainer.appendChild(iframe);
                        }
                      } else {
                        // Handle streaming sources
                        const videoContainer = document.querySelector('.aspect-video');
                        if (videoContainer) {
                          const iframe = document.createElement('iframe');
                          iframe.width = '100%';
                          iframe.height = '100%';
                          
                          // Set source based on active stream
                          switch(activeStream) {
                            case 'vidfast':
                              iframe.src = `https://vidfast.pro/movie/${movie.id}?autoPlay=true&title=true&poster=true`;
                              break;
                            case 'vidsrc':
                              iframe.src = `https://vidsrc.to/embed/movie/${movie.id}`;
                              break;
                            case '2embed':
                              iframe.src = `https://www.2embed.cc/embed/${movie.id}`;
                              break;
                            case 'embedsu':
                              iframe.src = `https://embed.su/embed/movie/${movie.id}`;
                              break;
                          }
                          
                          iframe.title = movie.title;
                          iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                          iframe.allowFullscreen = true;
                          iframe.className = 'w-full h-full';
                          videoContainer.innerHTML = '';
                          videoContainer.appendChild(iframe);
                        }
                      }
                    }}
                  >
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center group-hover:bg-black/60 transition-colors">
                      <div className="w-20 h-20 rounded-full bg-primary/90 flex items-center justify-center transform group-hover:scale-110 transition-transform">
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
                      videoContainer.innerHTML = '';
                      if (trailer) {
                        const iframe = document.createElement('iframe');
                        iframe.width = '100%';
                        iframe.height = '100%';
                        iframe.src = `https://www.youtube.com/embed/${trailer.key}?autoplay=1`;
                        iframe.title = movie.title;
                        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                        iframe.allowFullscreen = true;
                        iframe.className = 'w-full h-full';
                        videoContainer.appendChild(iframe);
                      } else {
                        // If no trailer available, show a message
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
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://vidfast.pro/movie/${movie.id}?autoPlay=true&title=true&poster=true`;
                      iframe.title = movie.title;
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
                  Vidfast
                </Button>
                <Button 
                  className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${activeStream === 'embedsu' ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-lg' : 'hover:bg-primary/90'}`}
                  variant={activeStream === 'embedsu' ? 'default' : 'outline'}
                  onClick={() => {
                    setActiveStream('embedsu');
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://embed.su/embed/movie/${movie.id}`;
                      iframe.title = movie.title;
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
                  Embed.su
                </Button>
                <Button 
                  className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${activeStream === 'vidsrc' ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-lg' : 'hover:bg-primary/90'}`}
                  variant={activeStream === 'vidsrc' ? 'default' : 'outline'}
                  onClick={() => {
                    setActiveStream('vidsrc');
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://vidsrc.to/embed/movie/${movie.id}`;
                      iframe.title = movie.title;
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
                  Vidsrc
                </Button>
                <Button 
                  className={`px-2 py-1 md:px-4 md:py-1.5 text-xs md:text-sm rounded-full transition-all duration-200 ${activeStream === '2embed' ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-lg' : 'hover:bg-primary/90'}`}
                  variant={activeStream === '2embed' ? 'default' : 'outline'}
                  onClick={() => {
                    setActiveStream('2embed');
                    const videoContainer = document.querySelector('.aspect-video');
                    if (videoContainer) {
                      const iframe = document.createElement('iframe');
                      iframe.width = '100%';
                      iframe.height = '100%';
                      iframe.src = `https://www.2embed.cc/embed/${movie.id}`;
                      iframe.title = movie.title;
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
                  2embed
                </Button>
              </div>
            </div>
          </div>
        </div>
        {/* Related Movies */}
        <div className="space-y-8">
          <h2 className="text-3xl font-bold">Related Movies</h2>
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4">
              {movie.genres.slice(0, 2).map((genre) => (
                <div key={genre.id} className="space-y-4">
                  <h3 className="text-xl font-semibold">{genre.name}</h3>
                  <div className="flex gap-4">
                    {relatedMovies
                      .filter((m: Movie) => 
                        m.genres && Array.isArray(m.genres) && 
                        m.genres.some((g: { id: number }) => g.id === genre.id) && 
                        m.id !== movie.id
                      )
                      .slice(0, 4)
                      .map((relatedMovie: Movie) => (
                        <div
                          key={relatedMovie.id}
                          className="w-48 group relative overflow-hidden rounded-lg card-shadow cursor-pointer flex-shrink-0"
                          onClick={() => window.location.href = `/movies/${relatedMovie.id}`}
                        >
                          <img
                            src={`${TMDB_IMAGE_BASE_URL}/w500${relatedMovie.poster_path}`}
                            alt={relatedMovie.title}
                            className="w-full aspect-[2/3] object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                            <div className="absolute bottom-0 p-3 space-y-1">
                              <h4 className="font-bold text-sm">{relatedMovie.title}</h4>
                              <p className="text-xs text-gray-300">
                                {new Date(relatedMovie.release_date).getFullYear()}
                              </p>
                              <div className="flex items-center gap-1">
                                <span className="text-yellow-400 text-xs">★</span>
                                <span className="text-xs">{relatedMovie.vote_average.toFixed(1)}</span>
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