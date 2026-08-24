import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/header';
import { Sidebar } from '@/components/sidebar';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'JoeFlix - Watch Movies & TV Shows',
  description: 'Watch your favorite movies and TV shows on JoeFlix',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} flex bg-background text-foreground`}>
        <Sidebar />
        <div className="flex flex-1 flex-col lg:pl-64 min-h-screen">
          <Header />
          <main className="flex-1 w-full">
            {children}
          </main>
          <footer className="bg-background/80 backdrop-blur-sm border-t border-border/40 py-8 mt-12 animate-on-scroll">
            <div className="container flex flex-col items-center justify-center gap-2">
              <div className="text-sm text-muted-foreground/80 font-medium">
                © {new Date().getFullYear()} JoeFlix. All rights reserved.
              </div>
              <p className="text-xs text-muted-foreground/50">Designed with modern web standards.</p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
