import { cache } from 'react';

export interface Genre {
  id: number;
  name: string;
}

const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export const getGenres = cache(async () => {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/genre/movie/list?api_key=${TMDB_API_KEY}`,
      { next: { revalidate: 24 * 60 * 60 } } // Cache for 24 hours
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch genres');
    }
    
    const data = await response.json();
    return data.genres as Genre[];
  } catch (error) {
    console.error('Error fetching genres:', error);
    return [];
  }
})