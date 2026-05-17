export type TmdbDateString = string; // "YYYY-MM-DD" (may be empty)

export interface TmdbMovie {
  id: number;
  adult: boolean;
  title: string;
  original_title: string;
  original_language: string;
  genre_ids: number[];
  overview: string;
  release_date: TmdbDateString;
  vote_average: number;
  vote_count: number;
  popularity: number;
  poster_path: string | null;
  backdrop_path: string | null;
  video: boolean;
}

export interface TmdbSearchResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbGenreListResponse {
  genres: TmdbGenre[];
}

export interface TmdbMovieDetails extends TmdbMovie {
  tagline: string;
  runtime: number | null;
  status: string;
  genres: TmdbGenre[];
}

