import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, switchMap, tap } from 'rxjs';

import { MovieCardComponent } from './movie-card.component';
import { TmdbService } from '../tmdb/tmdb.service';
import { TmdbMovie } from '../tmdb/tmdb.types';
import { SpinnerComponent } from '../ui/spinner.component';
import { environment } from '../../environments/environment';
import { MovieSelectionStore } from './movie-selection.store';

@Component({
  selector: 'cs-movie-search-page',
  standalone: true,
  imports: [FormsModule, MovieCardComponent, SpinnerComponent],
  template: `
    <div class="min-h-dvh">
      <header class="sticky top-0 z-40 border-b border-white/5 bg-surface-950/80 backdrop-blur">
        <div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 lg:max-w-[75vw]">
          <div class="flex items-center gap-3">
            <div class="h-9 w-9 rounded-xl bg-gradient-to-br from-red-500 to-red-700 shadow-sm"></div>
            <div class="leading-tight">
              <div class="text-sm font-semibold tracking-wide text-zinc-100">CineSearch</div>
              <div class="text-[12px] text-zinc-400">TMDb-powered movie search</div>
            </div>
          </div>

          <div class="hidden items-center gap-2 text-xs text-zinc-500 sm:flex">
            <span class="rounded-full bg-white/5 px-2 py-1 ring-1 ring-white/10">Dark</span>
            <span class="rounded-full bg-white/5 px-2 py-1 ring-1 ring-white/10">Responsive</span>
            <span class="rounded-full bg-white/5 px-2 py-1 ring-1 ring-white/10">Signals</span>
          </div>
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl px-4 py-8 lg:max-w-[75vw]">
        <div class="flex flex-col gap-4">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div class="text-2xl font-bold tracking-tight text-zinc-100">Find your next watch</div>
              <div class="mt-1 text-sm text-zinc-400">
                Search by title. Click a movie for details.
              </div>
            </div>

            <div class="w-full sm:max-w-md">
              <label class="block text-xs font-medium text-zinc-400">Search</label>
              <div class="mt-1 flex items-center gap-2 rounded-xl bg-surface-900 px-3 py-2 ring-1 ring-white/10 focus-within:ring-2 focus-within:ring-red-500/60">
                <span class="select-none text-zinc-400">⌕</span>
                <input
                  class="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  [ngModel]="query()"
                  (ngModelChange)="query.set($event)"
                  placeholder="e.g. Interstellar, Dune, Inception…"
                  autocomplete="off"
                  spellcheck="false"
                />
                @if (query().trim()) {
                  <button
                    type="button"
                    class="rounded-lg px-2 py-1 text-xs text-zinc-300 transition hover:bg-white/5 hover:text-zinc-100"
                    (click)="clear()"
                  >
                    Clear
                  </button>
                }
              </div>
            </div>
          </div>

          @if (missingKey()) {
            <div class="rounded-2xl bg-yellow-500/10 p-4 text-sm text-yellow-100 ring-1 ring-yellow-400/20">
              Add your TMDb API key in <code class="font-mono">src/environments/environment.ts</code> (field
              <code class="font-mono">tmdbApiKey</code>) and restart <code class="font-mono">ng serve</code>.
            </div>
          }

          @if (error(); as err) {
            <div class="rounded-2xl bg-red-500/10 p-4 text-sm text-red-200 ring-1 ring-red-500/20">
              {{ err }}
            </div>
          }

          <div class="mt-2">
            @if (loading()) {
              <div class="flex items-center gap-3 text-sm text-zinc-300">
                <cs-spinner className="shrink-0" />
                <span>Loading movies…</span>
              </div>
            } @else {
              @if (query().trim().length < 2) {
                @if (!movies().length) {
                  <div class="rounded-2xl bg-white/5 p-6 text-sm text-zinc-300 ring-1 ring-white/10">
                    Loading popular movies…
                  </div>
                }
              } @else if (!movies().length) {
                <div class="rounded-2xl bg-white/5 p-6 text-sm text-zinc-300 ring-1 ring-white/10">
                  No results for <span class="font-semibold text-zinc-100">“{{ query().trim() }}”</span>.
                </div>
              }
            }
          </div>

          <section class="mt-2">
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              @for (m of movies(); track m.id) {
                <cs-movie-card [movie]="m" (select)="openDetails($event)" />
              }
            </div>
          </section>
        </div>
      </main>
    </div>
  `,
})
export class MovieSearchPageComponent {
  private readonly tmdb = inject(TmdbService);
  private readonly router = inject(Router);
  private readonly selection = inject(MovieSelectionStore);

  query = signal('');
  movies = signal<TmdbMovie[]>([]);
  homeMovies = signal<TmdbMovie[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  missingKey = computed(() => {
    const hasAnyCred =
      !!environment.tmdbApiKey?.trim() || !!environment.tmdbReadAccessToken?.trim();
    return !hasAnyCred && this.query().trim().length >= 2;
  });

  constructor() {
    this.loadHome();

    toObservable(this.query)
      .pipe(
        map((q) => q.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        tap(() => {
          this.error.set(null);
        }),
        switchMap((q) => {
          if (q.length < 2) {
            this.movies.set(this.homeMovies());
            return of(null);
          }

          this.loading.set(true);
          return this.tmdb.searchMovies(q).pipe(
            catchError((err) => {
              // Most common: missing/invalid API key or CORS/connection issues.
              const msg =
                err?.status === 401 || err?.status === 403
                  ? 'TMDb authentication failed. Set tmdbApiKey (or tmdbReadAccessToken) in environment.ts.'
                  : 'Search failed. Please try again.';
              this.error.set(msg);
              this.movies.set([]);
              return of(null);
            }),
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((res) => {
        if (!res) return;
        this.movies.set(res.results ?? []);
      });
  }

  private loadHome() {
    this.loading.set(true);
    this.tmdb
      .getPopularMovies(1)
      .pipe(
        takeUntilDestroyed(),
        catchError((err) => {
          const msg =
            err?.status === 401 || err?.status === 403
              ? 'TMDb authentication failed. Set tmdbApiKey (or tmdbReadAccessToken) in environment.ts.'
              : 'Could not load popular movies.';
          this.error.set(msg);
          this.homeMovies.set([]);
          this.movies.set([]);
          return of(null);
        }),
        finalize(() => this.loading.set(false)),
      )
      .subscribe((res) => {
        if (!res) return;
        this.homeMovies.set(res.results ?? []);
        if (this.query().trim().length < 2) {
          this.movies.set(this.homeMovies());
        }
      });
  }

  clear() {
    this.query.set('');
  }

  openDetails(movie: TmdbMovie) {
    this.selection.selected.set(movie);
    this.router.navigate(['/movie', movie.id]);
  }
}

