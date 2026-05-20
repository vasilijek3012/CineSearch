import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of, take } from 'rxjs';

import { SpinnerComponent } from '../ui/spinner.component';
import { TmdbService } from '../tmdb/tmdb.service';
import { MovieSelectionStore } from './movie-selection.store';

interface RatedMovieEntry {
  rating: number;
  liked: string | null;
  disliked: string | null;
  movies: {
    id: number;
    tmdb_id: number;
    title: string;
    original_title: string;
    poster_path: string | null;
    release_date: string;
    adult: boolean;
  };
}

@Component({
  selector: 'cs-my-ratings-page',
  standalone: true,
  imports: [RouterLink, SpinnerComponent],
  template: `
    <div class="min-h-dvh">
      <header class="sticky top-0 z-40 border-b border-white/5 bg-surface-950/80 backdrop-blur">
        <div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 lg:max-w-[75vw]">
          <a
            routerLink="/"
            class="inline-flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-zinc-50"
          >
            ← Back to Search
          </a>
          <div class="text-sm font-semibold text-zinc-100">My Ratings</div>
          <div class="w-[110px]"></div>
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl px-4 py-8 lg:max-w-[75vw]">
        <div class="mb-6">
          <div class="text-2xl font-bold tracking-tight text-zinc-100">My Rated Movies</div>
          <div class="mt-1 text-sm text-zinc-400">
            @if (!loading() && !error()) {
              {{ ratings().length }} {{ ratings().length === 1 ? 'movie' : 'movies' }} rated
            }
          </div>
        </div>

        @if (loading()) {
          <div class="flex items-center gap-3 text-sm text-zinc-300">
            <cs-spinner className="shrink-0" />
            <span>Loading your ratings…</span>
          </div>
        } @else if (error(); as err) {
          <div class="rounded-2xl bg-red-500/10 p-4 text-sm text-red-200 ring-1 ring-red-500/20">
            {{ err }}
          </div>
        } @else if (!ratings().length) {
          <div class="rounded-2xl bg-white/5 p-8 text-center ring-1 ring-white/10">
            <div class="text-lg font-semibold text-zinc-200">No ratings yet</div>
            <div class="mt-2 text-sm text-zinc-400">
              Search for a movie and rate it to see it here.
            </div>
            <a
              routerLink="/"
              class="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
            >
              Browse Movies
            </a>
          </div>
        } @else {
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            @for (entry of ratings(); track entry.movies.tmdb_id) {
              <button
                type="button"
                class="group relative w-full overflow-hidden rounded-xl bg-surface-850 text-left shadow-sm ring-1 ring-white/5 transition hover:-translate-y-0.5 hover:bg-surface-800 hover:shadow-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                [disabled]="navigatingId() === entry.movies.tmdb_id"
                (click)="openMovie(entry.movies.tmdb_id)"
              >
                <div class="relative aspect-[2/3] w-full bg-surface-900">
                  @if (posterUrl(entry.movies.poster_path); as url) {
                    <img
                      [src]="url"
                      [alt]="entry.movies.title"
                      class="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      loading="lazy"
                    />
                  } @else {
                    <div class="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                      No poster
                    </div>
                  }

                  @if (navigatingId() === entry.movies.tmdb_id) {
                    <div class="absolute inset-0 flex items-center justify-center bg-black/50">
                      <cs-spinner />
                    </div>
                  }

                  <div class="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/10 to-transparent"></div>
                </div>

                <div class="flex flex-col gap-1.5 p-3">
                  <div class="line-clamp-2 text-sm font-semibold text-zinc-100">
                    {{ entry.movies.title }}
                  </div>
                  <div class="text-xs text-zinc-400">
                    {{ entry.movies.release_date?.slice(0, 4) || '—' }}
                  </div>
                  <div class="flex items-center gap-0.5">
                    @for (star of stars; track star) {
                      <span
                        class="text-sm leading-none"
                        [class]="entry.rating >= star ? 'text-yellow-400' : 'text-zinc-700'"
                      >★</span>
                    }
                    <span class="ml-1.5 text-xs text-zinc-400">{{ ratingLabels[entry.rating] }}</span>
                  </div>
                  @if (entry.liked) {
                    <div class="mt-0.5 line-clamp-2 text-xs text-zinc-400">
                      <span class="font-semibold text-green-400">+</span> {{ entry.liked }}
                    </div>
                  }
                  @if (entry.disliked) {
                    <div class="line-clamp-2 text-xs text-zinc-400">
                      <span class="font-semibold text-red-400">−</span> {{ entry.disliked }}
                    </div>
                  }
                </div>
              </button>
            }
          </div>
        }
      </main>
    </div>
  `,
})
export class MyRatingsPageComponent {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tmdb = inject(TmdbService);
  private readonly selection = inject(MovieSelectionStore);

  ratings = signal<RatedMovieEntry[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  navigatingId = signal<number | null>(null);

  readonly stars = [1, 2, 3, 4, 5];
  readonly ratingLabels: Record<number, string> = {
    1: 'Terrible',
    2: 'Bad',
    3: 'OK',
    4: 'Good',
    5: 'Excellent',
  };

  constructor() {
    this.http
      .get<RatedMovieEntry[]>('/api/ratings/mine')
      .pipe(
        takeUntilDestroyed(),
        catchError(() => {
          this.error.set('Failed to load your ratings. Please try again.');
          return of([]);
        }),
        finalize(() => this.loading.set(false)),
      )
      .subscribe((data) => this.ratings.set(data));
  }

  posterUrl(path: string | null) {
    return this.tmdb.posterUrl(path, 'w342');
  }

  openMovie(tmdbId: number) {
    this.navigatingId.set(tmdbId);
    this.tmdb
      .getMovieDetailsCached(tmdbId)
      .pipe(take(1))
      .subscribe({
        next: (details) => {
          this.selection.selected.set(details);
          this.router.navigate(['/movie', tmdbId]);
        },
        error: () => this.navigatingId.set(null),
      });
  }
}
