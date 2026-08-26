'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Tv,
  Film,
  Menu as MenuIcon,
  X,
  Moon,
  Smile,
  TrendingUp,
  Smartphone,
  Globe,
  ChevronDown,
  Monitor,
  MonitorPlay
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Close menu when route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const bottomNavItems = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Movies', href: '/movies', icon: Film },
    { name: 'TV Shows', href: '/tv-shows', icon: Tv },
  ];

  const drawerNavItems = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'TV show', href: '/tv-shows', icon: Tv },
    { name: 'Movie', href: '/movies', icon: Film },
    { name: 'Midnight', href: '/midnight', icon: Moon },
    { name: 'Animation', href: '/animation', icon: Smile },
    { name: 'Most Watched', href: '/most-watched', icon: TrendingUp },
    { name: 'JoeFlix App', href: '/app', icon: Smartphone },
  ];

  return (
    <>
      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-[100] flex items-center justify-around bg-black/90 backdrop-blur-xl border-t border-white/10 pt-3 pb-4 px-3 lg:hidden">
        {bottomNavItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 w-16 h-12 rounded-xl transition-all duration-200",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
              )}
            >
              <item.icon className={cn("h-5 w-5", isActive ? "scale-110" : "")} />
              <span className="text-[10px] font-medium">{item.name}</span>
            </Link>
          );
        })}
        
        <button
          onClick={() => setIsOpen(true)}
          className="flex flex-col items-center justify-center gap-1 w-16 h-12 rounded-xl text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all duration-200"
        >
          <MenuIcon className="h-5 w-5" />
          <span className="text-[10px] font-medium">Menu</span>
        </button>
      </div>

      {/* Full Screen Slide-out Menu */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 right-0 z-50 w-4/5 max-w-sm bg-background border-l border-white/10 flex flex-col lg:hidden overflow-y-auto custom-scrollbar shadow-2xl"
            >
              <div className="flex items-center justify-between p-4 border-b border-border/50">
                <Link href="/" className="flex items-center gap-2" onClick={() => setIsOpen(false)}>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-blue-600">
                    <div className="h-0 w-0 border-y-[6px] border-y-transparent border-l-[10px] border-l-white ml-1" />
                  </div>
                  <span className="text-xl font-bold tracking-wide">JoeFlix</span>
                </Link>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Language Selector */}
              <div className="p-4">
                <button className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground bg-accent/30 hover:bg-accent hover:text-accent-foreground transition-colors border border-border/50">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    <span>ENGLISH</span>
                  </div>
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              {/* Main Navigation */}
              <nav className="flex-1 px-4 py-2 space-y-1">
                {drawerNavItems.map((item) => {
                  const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200",
                        isActive 
                          ? "bg-accent/80 text-primary border border-primary/20" 
                          : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                      )}
                    >
                      <item.icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground")} />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>

              {/* Download Section */}
              <div className="p-4 mt-auto mb-20">
                <div className="rounded-2xl border border-border/50 bg-accent/30 p-4">
                  <h3 className="mb-3 text-xs font-semibold text-muted-foreground">Get JoeFlix</h3>
                  <div className="space-y-2">
                    <button className="flex w-full items-center gap-3 rounded-xl bg-primary px-3 py-2 text-left text-primary-foreground transition-transform hover:scale-[1.02]">
                      <Smartphone className="h-5 w-5" />
                      <div>
                        <div className="text-sm font-bold">JoeFlix App</div>
                        <div className="text-[10px] opacity-80">For mobile & tablet</div>
                      </div>
                    </button>
                    <button className="flex w-full items-center gap-3 rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-left transition-colors hover:bg-accent">
                      <Monitor className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <div className="text-sm font-semibold">Mac DMG</div>
                        <div className="text-[10px] text-muted-foreground">For macOS</div>
                      </div>
                    </button>
                    <button className="flex w-full items-center gap-3 rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-left transition-colors hover:bg-accent">
                      <Monitor className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <div className="text-sm font-semibold">Windows EXE</div>
                        <div className="text-[10px] text-muted-foreground">For Windows</div>
                      </div>
                    </button>
                    <button className="flex w-full items-center gap-3 rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-left transition-colors hover:bg-accent">
                      <MonitorPlay className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <div className="text-sm font-semibold">TV APK</div>
                        <div className="text-[10px] text-muted-foreground">Android TV</div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
