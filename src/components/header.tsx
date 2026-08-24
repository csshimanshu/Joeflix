'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuLink,
} from '@/components/ui/navigation-menu';
import { getGenres, type Genre } from '@/lib/genres';
import { Menu, X } from 'lucide-react';

interface SearchResult {
  id: number;
  title?: string;
  name?: string;
  media_type: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string;
}

export function Header() {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
  const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

  useEffect(() => {
    const loadGenres = async () => {
      const genreData = await getGenres();
      setGenres(genreData);
      setMounted(true);
    };
    loadGenres();
  }, []);

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === '/' && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        const searchInput = document.querySelector('input[type="text"]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, []);

  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        try {
          const response = await fetch(
            `${TMDB_BASE_URL}/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(searchQuery)}&page=1`
          );
          const data = await response.json();
          setSearchResults(data.results.slice(0, 6));
          setShowResults(true);
        } catch (error) {
          console.error('Error searching:', error);
        }
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [searchQuery]);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 md:h-20 items-center justify-between px-2 md:px-4">
        {/* Mobile Menu Button - Moved to left */}
        <button
          className="md:hidden p-1.5 hover:bg-accent rounded-lg order-first"
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          {isMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>

        <div className="flex items-center">
          <a href="/" className="flex items-center">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-primary/90 rounded-lg flex items-center justify-center mr-2 md:mr-3">
              <span className="text-base md:text-xl font-bold text-primary-foreground">J</span>
            </div>
            <span className="text-base md:text-xl font-bold">Joeflix</span>
          </a>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:block flex-1">
          <NavigationMenu>
            <NavigationMenuList className="flex gap-4 items-center">
              <NavigationMenuItem>
                <NavigationMenuLink 
                  className="group inline-flex h-10 w-max items-center justify-center rounded-xl bg-background/90 px-5 py-2 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground hover:scale-105 focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50 nav-item shadow-md hover:shadow-lg hover:shadow-primary/25 backdrop-blur-sm border border-border/50 shadow-[0_2px_8px_rgba(255,255,255,0.1)] hover:shadow-[0_4px_12px_rgba(255,255,255,0.15)]" 
                  href="/movies"
                >
                  Movies
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink 
                  className="group inline-flex h-10 w-max items-center justify-center rounded-xl bg-background/90 px-5 py-2 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground hover:scale-105 focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50 nav-item shadow-md hover:shadow-lg hover:shadow-primary/25 backdrop-blur-sm border border-border/50 shadow-[0_2px_8px_rgba(255,255,255,0.1)] hover:shadow-[0_4px_12px_rgba(255,255,255,0.15)]" 
                  href="/tv-shows"
                >
                  TV Shows
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink 
                  className="group inline-flex h-10 w-max items-center justify-center rounded-xl bg-background/90 px-5 py-2 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground hover:scale-105 focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50 nav-item shadow-md hover:shadow-lg hover:shadow-primary/25 backdrop-blur-sm border border-border/50 shadow-[0_2px_8px_rgba(255,255,255,0.1)] hover:shadow-[0_4px_12px_rgba(255,255,255,0.15)]" 
                  href="/genres"
                >
                  Genres
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger className="px-6 nav-item shadow-md hover:shadow-lg hover:shadow-primary/25 bg-background/90 backdrop-blur-sm border border-border/50 shadow-[0_2px_8px_rgba(255,255,255,0.1)] hover:shadow-[0_4px_12px_rgba(255,255,255,0.15)]">Categories</NavigationMenuTrigger>
                {mounted && (
                  <NavigationMenuContent>
                    <div className="p-6 w-[300px] md:w-[600px] lg:w-[800px]">
                      <ul className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
                        {genres.map((genre) => (
                          <li key={genre.id}>
                            <NavigationMenuLink
                              className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                              href={`/categories/${genre.id}`}
                            >
                              {genre.name}
                            </NavigationMenuLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </NavigationMenuContent>
                )}
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="absolute top-20 left-0 right-0 bg-background/95 backdrop-blur-md border-t border-border/50 md:hidden">
            <nav className="container py-4">
              <ul className="space-y-4">
                <li>
                  <a href="/movies" className="block px-4 py-2 rounded-lg hover:bg-accent/50 transition-colors">
                    Movies
                  </a>
                </li>
                <li>
                  <a href="/tv-shows" className="block px-4 py-2 rounded-lg hover:bg-accent/50 transition-colors">
                    TV Shows
                  </a>
                </li>
                <li>
                  <a href="/genres" className="block px-4 py-2 rounded-lg hover:bg-accent/50 transition-colors">
                    Genres
                  </a>
                </li>
                <li className="border-t border-border/50 pt-4">
                  <div className="px-4">
                    <h3 className="text-sm font-semibold mb-2">Categories</h3>
                    <ul className="grid grid-cols-2 gap-2">
                      {genres.map((genre) => (
                        <li key={genre.id}>
                          <a
                            href={`/categories/${genre.id}`}
                            className="block text-sm py-1 hover:text-primary transition-colors"
                          >
                            {genre.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              </ul>
            </nav>
          </div>
        )}

        <div className="flex items-center gap-2 md:gap-8">
          <div className="relative w-full md:w-auto">
            <input
              type="text"
              placeholder="Press / to search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setShowResults(true)}
              className="w-full md:w-64 px-3 py-1.5 text-xs md:text-sm rounded-xl bg-background/90 border border-border/50 focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            {showResults && searchResults.length > 0 && (
              <div className="absolute top-full mt-2 w-full md:w-96 bg-background/95 backdrop-blur-md rounded-xl shadow-lg border border-border/50 overflow-hidden z-50">
                {searchResults.map((result) => (
                  <a
                    key={result.id}
                    href={`/${result.media_type === 'movie' ? 'movies' : 'tv-shows'}/${result.id}`}
                    className="flex items-center gap-4 p-4 hover:bg-accent/50 transition-colors"
                    onClick={() => setShowResults(false)}
                  >
                    <img
                      src={`${TMDB_IMAGE_BASE_URL}/w92${result.poster_path}`}
                      alt={result.title || result.name}
                      className="w-12 h-18 object-cover rounded-md"
                    />
                    <div>
                      <h3 className="font-medium text-sm">{result.title || result.name}</h3>
                      <p className="text-xs text-gray-400">
                        {new Date(result.release_date || result.first_air_date || '').getFullYear() || 'N/A'}
                        {' • '}
                        {result.media_type === 'movie' ? 'Movie' : 'TV Show'}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
          <Button variant="outline" size="sm" className="hover-effect hidden md:inline-flex text-xs md:text-sm px-3 py-1.5">Sign In</Button>
        </div>
      </div>
    </header>
  );
}