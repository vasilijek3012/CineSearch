import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of } from 'rxjs';

import { TmdbService } from '../tmdb/tmdb.service';
import { TmdbMovie, TmdbMovieDetails } from '../tmdb/tmdb.types';
import { SpinnerComponent } from '../ui/spinner.component';

@Component({
  selector: 'cs-movie-details-modal',
  standalone: true,
  imports: [SpinnerComponent],
  template: `
    @if (movie(); as m) {
      <div
        class="fixed inset-0 z-50"
        (click)="onBackdropClick($event)"
        aria-label="Movie details"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/70 backdrop-blur-[2px]"></div>

        <div class="absolute inset-0 overflow-y-auto">
          <div class="mx-auto flex min-h-full max-w-3xl items-center px-4 py-8">
            <div
              class="w-full overflow-hidden rounded-2xl bg-surface-900 shadow-lift ring-1 ring-white/10"
            >
              <div class="relative">
                @if (backdropUrl(); as bg) {
                  <img [src]="bg" [alt]="m.title" class="h-56 w-full object-cover" />
                } @else {
                  <div class="h-56 w-full bg-gradient-to-br from-surface-800 to-black"></div>
                }

                <div class="absolute inset-0 bg-gradient-to-t from-surface-900 via-surface-900/10 to-transparent"></div>

                <button
                  type="button"
                  class="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-zinc-100 ring-1 ring-white/10 transition hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                  (click)="close.emit()"
                  aria-label="Close"
                >
                  ✕
                </button>

                <div class="absolute bottom-0 left-0 right-0 p-5">
                  <div class="text-xl font-bold tracking-tight text-zinc-100">
                    {{ m.title }}
                  </div>
                  <div class="mt-1 flex flex-wrap items-center gap-2 text-sm text-zinc-300">
                    <span class="text-zinc-400">{{ releaseYear() || '—' }}</span>
                    <span class="text-zinc-500">•</span>
                    <span class="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 ring-1 ring-white/10">
                      <span class="text-[11px] text-zinc-300">TMDb</span>
                      <span class="font-semibold text-zinc-100">{{ rating() }}</span>
                    </span>
                    @if (details(); as d) {
                      @if (d.runtime) {
                        <span class="text-zinc-500">•</span>
                        <span>{{ d.runtime }}m</span>
                      }
                      @if (d.genres.length) {
                        <span class="text-zinc-500">•</span>
                        <span class="text-zinc-300">
                          {{ genreLine() }}
                        </span>
                      }
                    }
                  </div>
                </div>
              </div>

              <div class="p-5">
                @if (detailsError(); as err) {
                  <div class="mb-4 rounded-xl bg-red-500/10 p-4 text-sm text-red-200 ring-1 ring-red-500/20">
                    {{ err }}
                  </div>
                }

                <div class="space-y-3">
                  @if (details()?.tagline) {
                    <div class="text-sm italic text-zinc-300">
                      “{{ details()!.tagline }}”
                    </div>
                  }

                  <div class="text-sm leading-relaxed text-zinc-200">
                    {{ m.overview || 'No overview available.' }}
                  </div>

                  @if (loading()) {
                    <div class="flex items-center gap-3 pt-1 text-sm text-zinc-400">
                      <cs-spinner className="shrink-0" />
                      <span>Loading full details…</span>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class MovieDetailsModalComponent {
  private readonly tmdb = inject(TmdbService);

  movie = input<TmdbMovie | null>(null);
  close = output<void>();

  details = signal<TmdbMovieDetails | null>(null);
  loading = signal(false);
  detailsError = signal<string | null>(null);

  backdropUrl = computed(() => {
    const m = this.movie();
    if (!m) return null;
    return this.tmdb.backdropUrl(m.backdrop_path, 'w1280') || this.tmdb.posterUrl(m.poster_path, 'w780');
  });

  releaseYear = computed(() => {
    const m = this.movie();
    if (!m) return null;
    const d = m.release_date?.trim();
    if (!d) return null;
    return d.slice(0, 4);
  });

  rating = computed(() => {
    const m = this.movie();
    const v = m?.vote_average ?? 0;
    return (Math.round(v * 10) / 10).toFixed(1);
  });

  genreLine = computed(() =>
    (this.details()?.genres ?? []).slice(0, 3).map((g) => g.name).join(' · '),
  );

  constructor() {
    effect(() => {
      const m = this.movie();
      this.details.set(null);
      this.detailsError.set(null);
      if (!m) return;

      this.loading.set(true);
      this.tmdb
        .getMovieDetailsCached(m.id)
        .pipe(
          takeUntilDestroyed(),
          catchError(() => {
            this.detailsError.set('Could not load movie details. Check your TMDb API key/token.');
            return of(null);
          }),
          finalize(() => this.loading.set(false)),
        )
        .subscribe((d) => {
          if (d) this.details.set(d);
        });
    });
  }

  onBackdropClick(ev: MouseEvent) {
    if (ev.target === ev.currentTarget) this.close.emit();
  }
}

