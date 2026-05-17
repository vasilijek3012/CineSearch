import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';

import { environment } from '../../environments/environment';
import {
  TmdbGenre,
  TmdbGenreListResponse,
  TmdbMovie,
  TmdbMovieDetails,
  TmdbSearchResponse,
} from './tmdb.types';

const TMDB_API_BASE = 'https://api.themoviedb.org/3';

@Injectable({ providedIn: 'root' })
export class TmdbService {
  private readonly http = inject(HttpClient);
  private readonly detailsCache = new Map<number, Observable<TmdbMovieDetails>>();
  private genresCache?: Observable<Map<number, string>>;

  getPopularMovies(page = 1) {
    return this.http.get<TmdbSearchResponse<TmdbMovie>>(`${TMDB_API_BASE}/movie/popular`, {
      headers: this.authHeaders(),
      params: this.authParams().set('language', 'en-US').set('page', String(page)),
    });
  }

  searchMovies(query: string) {
    return this.http.get<TmdbSearchResponse<TmdbMovie>>(
      `${TMDB_API_BASE}/search/movie`,
      {
        headers: this.authHeaders(),
        params: this.authParams()
          .set('query', query)
          .set('include_adult', 'false')
          .set('language', 'en-US')
          .set('page', '1'),
      },
    );
  }

  getMovieDetails(movieId: number) {
    return this.http.get<TmdbMovieDetails>(`${TMDB_API_BASE}/movie/${movieId}`, {
      headers: this.authHeaders(),
      params: this.authParams().set('language', 'en-US'),
    });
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
      .get<TmdbGenreListResponse>(`${TMDB_API_BASE}/genre/movie/list`, {
        headers: this.authHeaders(),
        params: this.authParams().set('language', 'en-US'),
      })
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

  private authHeaders(): HttpHeaders | undefined {
    const token = environment.tmdbReadAccessToken?.trim();
    if (!token) return undefined;
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  private authParams(): HttpParams {
    const token = environment.tmdbReadAccessToken?.trim();
    if (token) return new HttpParams();

    const apiKey = environment.tmdbApiKey?.trim();
    if (!apiKey) return new HttpParams();
    return new HttpParams().set('api_key', apiKey);
  }
}

