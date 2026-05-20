import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';

import {
  TmdbGenreListResponse,
  TmdbMovie,
  TmdbMovieDetails,
  TmdbSearchResponse,
} from './tmdb.types';

@Injectable({ providedIn: 'root' })
export class TmdbService {
  private readonly http = inject(HttpClient);
  private readonly detailsCache = new Map<number, Observable<TmdbMovieDetails>>();
  private genresCache?: Observable<Map<number, string>>;

  getPopularMovies(page = 1) {
    return this.http.get<TmdbSearchResponse<TmdbMovie>>('/api/movies/popular', {
      params: { page: String(page) },
    });
  }

  searchMovies(query: string) {
    return this.http.get<TmdbSearchResponse<TmdbMovie>>('/api/movies/search', {
      params: { query },
    });
  }

  getMovieDetails(movieId: number) {
    return this.http.get<TmdbMovieDetails>(`/api/movies/${movieId}`);
  }

  getMovieDetailsCached(movieId: number) {
    const hit = this.detailsCache.get(movieId);
    if (hit) return hit;

    const req = this.getMovieDetails(movieId).pipe(shareReplay({ bufferSize: 1, refCount: false }));
    this.detailsCache.set(movieId, req);
    return req;
  }

  getMovieGenresMapCached() {
    if (this.genresCache) return this.genresCache;

    this.genresCache = this.http
      .get<TmdbGenreListResponse>('/api/movies/genres')
      .pipe(
        map((res) => {
          const mapOut = new Map<number, string>();
          for (const g of res.genres ?? []) mapOut.set(g.id, g.name);
          return mapOut;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );

    return this.genresCache;
  }

  posterUrl(path: string | null, size: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780' = 'w500') {
    if (!path) return null;
    return `https://image.tmdb.org/t/p/${size}${path}`;
  }

  backdropUrl(path: string | null, size: 'w300' | 'w780' | 'w1280' | 'original' = 'w1280') {
    if (!path) return null;
    return `https://image.tmdb.org/t/p/${size}${path}`;
  }
}
