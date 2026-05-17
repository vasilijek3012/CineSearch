import { Injectable, inject } from '@angular/core';

import { supabase } from '../auth/supabase.client';
import { AuthService } from '../auth/auth.service';
import type { TmdbMovie } from '../tmdb/tmdb.types';

@Injectable({ providedIn: 'root' })
export class RatingService {
  private readonly auth = inject(AuthService);

  async rateMovie(movie: TmdbMovie, rating: number): Promise<void> {
    const user = this.auth.user();
    if (!user) throw new Error('Not signed in');

    // Ensure row exists in user_profiles (trigger handles new sign-ups, this covers edge cases)
    await supabase
      .from('user_profiles')
      .upsert({ id: user.id, email: user.email ?? '' }, { onConflict: 'id', ignoreDuplicates: true });

    // Find or create the movie row — never duplicate by tmdb_id
    const movieId = await this.findOrCreateMovie(movie);

    // Upsert rating (insert first time, update on re-rate)
    const { error } = await supabase
      .from('movie_ratings')
      .upsert(
        { user_id: user.id, movie_id: movieId, rating },
        { onConflict: 'user_id,movie_id' },
      );

    if (error) throw error;
  }

  async getUserRating(tmdbId: number): Promise<number | null> {
    const user = this.auth.user();
    if (!user) return null;

    const { data: movieRow } = await supabase
      .from('movies')
      .select('id')
      .eq('tmdb_id', tmdbId)
      .maybeSingle();

    if (!movieRow) return null;

    const { data } = await supabase
      .from('movie_ratings')
      .select('rating')
      .eq('user_id', user.id)
      .eq('movie_id', (movieRow as { id: number })['id'])
      .maybeSingle();

    return (data as { rating: number } | null)?.rating ?? null;
  }

  private async findOrCreateMovie(movie: TmdbMovie): Promise<number> {
    // Check if the movie already exists
    const { data: existing } = await supabase
      .from('movies')
      .select('id')
      .eq('tmdb_id', movie.id)
      .maybeSingle();

    if (existing) return (existing as { id: number })['id'];

    // Not found — insert it
    const { data: inserted, error } = await supabase
      .from('movies')
      .insert({
        tmdb_id: movie.id,
        title: movie.title,
        original_title: movie.original_title,
        poster_path: movie.poster_path ?? null,
        release_date: movie.release_date || null,
        adult: movie.adult,
      })
      .select('id')
      .single();

    if (error) {
      // Unique violation: another user inserted the same movie in a race — fetch it
      if (error.code === '23505') {
        const { data: retry } = await supabase
          .from('movies')
          .select('id')
          .eq('tmdb_id', movie.id)
          .single();
        return (retry as { id: number })['id'];
      }
      throw error;
    }

    return (inserted as { id: number })['id'];
  }
}
