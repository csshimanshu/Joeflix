'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  Tv, 
  Film, 
  Moon, 
  Smile, 
  TrendingUp, 
  Smartphone,
  Monitor,
  MonitorPlay,
  Globe,
  ChevronDown
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'TV show', href: '/tv-shows', icon: Tv },
    { name: 'Movie', href: '/movies', icon: Film },
    { name: 'Midnight', href: '/midnight', icon: Moon },
    { name: 'Animation', href: '/animation', icon: Smile },
    { name: 'Most Watched', href: '/most-watched', icon: TrendingUp },
    { name: 'JoeFlix App', href: '/app', icon: Smartphone },
  ];

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border/50 bg-background flex flex-col hidden lg:flex overflow-y-auto overflow-x-hidden custom-scrollbar">
      {/* Logo */}
      <div className="flex h-20 items-center px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-blue-600">
            <div className="h-0 w-0 border-y-[6px] border-y-transparent border-l-[10px] border-l-white ml-1" />
          </div>
          <span className="text-xl font-bold tracking-wide">JoeFlix</span>
        </Link>
      </div>

      {/* Language Selector */}
      <div className="px-6 mb-6">
        <button className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            <span>ENGLISH</span>
          </div>
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200",
                isActive 
                  ? "bg-accent/80 text-primary" 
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
      <div className="p-4 mt-auto">
        <div className="rounded-2xl border border-border/50 bg-accent/30 p-4">
          <h3 className="mb-3 text-xs font-semibold text-muted-foreground">Get JoeFlix</h3>
          <div className="space-y-2">
            <button className="flex w-full items-center gap-3 rounded-xl bg-primary px-3 py-2 text-left text-primary-foreground transition-transform hover:scale-105">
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
    </aside>
  );
}
