import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/header';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Joeflix - Movie Streaming',
  description: 'Watch your favorite movies and TV shows on Joeflix',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Header />
        <main className="min-h-screen">
          {children}
        </main>
        <footer className="bg-background py-6">
          <div className="container flex items-center justify-center">
            <div className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} Joeflix. All rights reserved.
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
