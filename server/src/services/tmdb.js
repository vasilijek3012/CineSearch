const BASE = 'https://api.themoviedb.org/3';

async function tmdbFetch(path, extra = {}) {
  const token = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  const apiKey = process.env.TMDB_API_KEY?.trim();

  const params = new URLSearchParams({ language: 'en-US', ...extra });
  if (!token && apiKey) params.set('api_key', apiKey);

  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}?${params}`, { headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.status_message ?? `TMDb ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

export const getPopularMovies = (page = 1) =>
  tmdbFetch('/movie/popular', { page: String(page) });

export const searchMovies = (query) =>
  tmdbFetch('/search/movie', { query, include_adult: 'false', page: '1' });

export const getMovieDetails = (id) =>
  tmdbFetch(`/movie/${id}`);

export const getGenres = () =>
  tmdbFetch('/genre/movie/list');
