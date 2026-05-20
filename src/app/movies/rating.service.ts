import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type { TmdbMovie } from '../tmdb/tmdb.types';

export interface UserMovieReview {
  rating: number;
  liked: string | null;
  disliked: string | null;
}

@Injectable({ providedIn: 'root' })
export class RatingService {
  private readonly http = inject(HttpClient);

  async rateMovie(
    movie: TmdbMovie,
    rating: number,
    liked?: string,
    disliked?: string,
  ): Promise<void> {
    await firstValueFrom(this.http.post('/api/ratings', { movie, rating, liked, disliked }));
  }

  async getUserReview(tmdbId: number): Promise<UserMovieReview | null> {
    const res = await firstValueFrom(
      this.http.get<{ rating: number | null; liked: string | null; disliked: string | null }>(
        `/api/ratings/movie/${tmdbId}`,
      ),
    );
    if (res.rating === null) return null;
    return { rating: res.rating, liked: res.liked, disliked: res.disliked };
  }
}
