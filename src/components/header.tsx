'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Crown, Download, User, Grid, Play, Gift, Smartphone, Tv, MonitorDown, LayoutDashboard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SearchResult {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  media_type: string;
  vote_average: number;
}

export function Header() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [showDownloadPopup, setShowDownloadPopup] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        (desktopSearchRef.current && desktopSearchRef.current.contains(target)) ||
        (mobileSearchRef.current && mobileSearchRef.current.contains(target))
      ) {
        return;
      }
      setShowResults(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const debounceTimer = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://api.themoviedb.org/3/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(searchQuery)}`
        );
        const data = await response.json();
        setSearchResults(
          (data.results || [])
            .filter((r: SearchResult) => r.media_type === 'movie' || r.media_type === 'tv')
            .slice(0, 6)
        );
      } catch (error) {
        console.error('Search error:', error);
      }
    }, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery, TMDB_API_KEY]);

  const handleResultClick = (result: SearchResult) => {
    setShowResults(false);
    setSearchQuery('');
    setIsMobileSearchOpen(false);
    const path = result.media_type === 'movie' ? `/movies/${result.id}` : `/tv-shows/${result.id}`;
    router.push(path);
  };

  const renderSearchDropdown = () => (
    <AnimatePresence>
      {showResults && searchResults.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="absolute top-full left-0 mt-2 w-full bg-accent/95 backdrop-blur-xl rounded-xl shadow-2xl border border-border/50 overflow-hidden z-50"
        >
          {searchResults.map((result) => (
            <button
              key={result.id}
              onClick={() => handleResultClick(result)}
              className="flex items-center gap-3 p-3 w-full text-left hover:bg-background/80 transition-colors"
            >
              {result.poster_path ? (
                <img
                  src={`${TMDB_IMAGE_BASE_URL}/w92${result.poster_path}`}
                  alt={result.title || result.name || ''}
                  className="w-9 h-13 object-cover rounded-md flex-shrink-0"
                />
              ) : (
                <div className="w-9 h-13 bg-background rounded-md flex-shrink-0" />
              )}
              <div className="min-w-0">
                <h3 className="font-medium text-sm text-foreground truncate">{result.title || result.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {(() => {
                    const dateStr = result.release_date || result.first_air_date;
                    if (!dateStr) return 'N/A';
                    const year = new Date(dateStr).getFullYear();
                    return isNaN(year) ? 'N/A' : year;
                  })()}
                  {' · '}
                  {result.media_type === 'movie' ? 'Movie' : 'TV Show'}
                  {result.vote_average > 0 && ` · ★ ${result.vote_average.toFixed(1)}`}
                </p>
              </div>
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <header
      className={`sticky top-0 z-30 w-full transition-all duration-300 flex flex-col ${
        isScrolled ? 'bg-background/90 backdrop-blur-xl border-b border-border/30 shadow-lg shadow-black/20' : 'bg-transparent'
      }`}
    >
      <div className="flex h-14 items-center justify-between px-4 lg:px-6 gap-3">
        {/* Mobile: Logo ONLY */}
        <div className="flex items-center gap-3 lg:hidden">
          <div className="flex items-center gap-2" onClick={() => router.push('/')}>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-primary to-blue-600 cursor-pointer">
              <div className="h-0 w-0 border-y-[5px] border-y-transparent border-l-[8px] border-l-white ml-0.5" />
            </div>
            <span className="text-lg font-bold tracking-wide cursor-pointer">JoeFlix</span>
          </div>
        </div>

        {/* Desktop Search */}
        <div className="flex-1 max-w-lg relative hidden lg:block" ref={desktopSearchRef}>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search movies / TV Shows..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowResults(true);
              }}
              onFocus={() => setShowResults(true)}
              className="h-10 w-full rounded-full border-0 bg-accent/60 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all placeholder:text-muted-foreground/60"
            />
          </div>
          {renderSearchDropdown()}
        </div>

        {/* Right buttons */}
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/20 px-3 py-1.5 md:px-4 text-[10px] md:text-xs font-bold text-amber-400 transition-all hover:bg-amber-500/25 hover:border-amber-500/30">
            <Crown className="h-3.5 w-3.5" />
            Premium
          </button>
          
          <div 
            className="hidden lg:flex relative"
            onMouseEnter={() => setShowDownloadPopup(true)}
            onMouseLeave={() => setShowDownloadPopup(false)}
          >
            <button className="flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/20 px-4 py-1.5 text-xs font-bold text-primary transition-all hover:bg-primary/20 hover:border-primary/30">
              <Download className="h-3.5 w-3.5" />
              Download App
            </button>
            
            <AnimatePresence>
              {showDownloadPopup && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="absolute top-full right-0 mt-3 w-[450px] rounded-2xl bg-gradient-to-br from-[#0d2a4a] to-[#0f4d3a] p-6 shadow-2xl border border-white/10 z-50 text-white"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold">Download App</h3>
                    <button className="text-sm text-gray-300 hover:text-white flex items-center transition-colors">
                      View more <svg className="w-4 h-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </button>
                  </div>

                  <div className="space-y-4 mb-6">
                    <div className="flex items-start gap-3">
                      <Grid className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                      <p className="text-sm text-gray-200">Enjoy unlimited movies and shows</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <Play className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                      <p className="text-sm text-gray-200">Download your favorite content to watch offline</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <Gift className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                      <p className="text-sm text-gray-200">Simple interface & smooth performance</p>
                    </div>
                  </div>

                  <div className="h-px bg-white/10 w-full mb-5" />

                  <p className="text-sm text-gray-300 mb-4">Scan QR code to download or</p>

                  <div className="flex gap-6">
                    <div className="flex-1 space-y-2.5">
                      <button className="flex items-center gap-3 w-full bg-gradient-to-r from-cyan-400/90 to-emerald-400/90 p-2.5 rounded-xl hover:opacity-90 transition-opacity text-left">
                        <div className="w-8 h-8 rounded-lg bg-black/10 flex items-center justify-center shrink-0">
                          <Smartphone className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-black leading-tight">Download JoeFlix</p>
                          <p className="text-[11px] text-black/70">For phones and tablets</p>
                        </div>
                      </button>

                      <button className="flex items-center gap-3 w-full bg-white/10 hover:bg-white/15 border border-white/5 p-2.5 rounded-xl transition-colors text-left">
                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                          <Tv className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white leading-tight">JoeFlix TV APK</p>
                          <p className="text-[11px] text-gray-400">For Android TV</p>
                        </div>
                      </button>

                      <button className="flex items-center gap-3 w-full bg-white/10 hover:bg-white/15 border border-white/5 p-2.5 rounded-xl transition-colors text-left">
                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                          <MonitorDown className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white leading-tight">JoeFlix for Mac</p>
                          <p className="text-[11px] text-gray-400">DMG installer</p>
                        </div>
                      </button>

                      <button className="flex items-center gap-3 w-full bg-white/10 hover:bg-white/15 border border-white/5 p-2.5 rounded-xl transition-colors text-left">
                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                          <LayoutDashboard className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white leading-tight">JoeFlix for Windows</p>
                          <p className="text-[11px] text-gray-400">EXE installer</p>
                        </div>
                      </button>
                    </div>

                    <div className="w-36 h-36 shrink-0 bg-white p-2 rounded-xl flex items-center justify-center relative self-end mb-2">
                      <div className="absolute -inset-1 border-2 border-emerald-400/50 rounded-xl" style={{ clipPath: 'polygon(0 0, 20px 0, 0 20px, 0 0, 100% 0, 100% 20px, 100% 0, 100% 100%, 100% calc(100% - 20px), 100% 100%, calc(100% - 20px) 100%, 0 100%, 20px 100%, 0 100%, 0 calc(100% - 20px))' }} />
                      <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://joeflix.com" alt="QR Code" className="w-full h-full object-contain" />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/80 hover:bg-accent transition-colors">
            <User className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="w-full px-4 pb-3 lg:hidden relative" ref={mobileSearchRef}>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search movies / TV Shows..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowResults(true);
            }}
            onFocus={() => setShowResults(true)}
            className="h-10 w-full rounded-full border border-white/5 bg-accent/60 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all placeholder:text-muted-foreground/60"
          />
        </div>
        {renderSearchDropdown()}
      </div>
    </header>
  );
}