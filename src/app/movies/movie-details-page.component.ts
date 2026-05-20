import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';

import { TmdbService } from '../tmdb/tmdb.service';
import { MovieSelectionStore } from './movie-selection.store';
import { RatingService } from './rating.service';

@Component({
  selector: 'cs-movie-details-page',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    @if (movie(); as m) {
      <div class="min-h-dvh">
        <header class="sticky top-0 z-40 border-b border-white/5 bg-surface-950/80 backdrop-blur">
          <div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 lg:max-w-[75vw]">
            <a
              routerLink="/"
              class="inline-flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-zinc-50"
            >
              ← Back
            </a>
            <div class="text-sm font-semibold text-zinc-100">Movie details</div>
            <div class="w-[70px]"></div>
          </div>
        </header>

        <main class="mx-auto w-full max-w-6xl px-6 py-10 lg:max-w-[75vw]">
          <div class="grid gap-8 lg:grid-cols-[340px_1fr]">

            <!-- Left: poster only -->
            <div>
              <div class="overflow-hidden rounded-2xl bg-surface-900 ring-1 ring-white/10">
                <div class="aspect-[2/3] w-full bg-surface-900">
                  @if (posterUrl(); as url) {
                    <img [src]="url" [alt]="m.title" class="h-full w-full object-cover" />
                  } @else {
                    <div class="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                      No poster
                    </div>
                  }
                </div>
              </div>
            </div>

            <!-- Right: all content -->
            <div class="space-y-5">

              <!-- Title + metadata -->
              <div>
                <div class="text-4xl font-bold tracking-tight text-zinc-100">{{ m.title }}</div>
                <div class="mt-2 text-base text-zinc-400">
                  {{ formattedReleaseDate() || '—' }} • {{ m.original_language.toUpperCase() }} • ID {{ m.id }}
                </div>
              </div>

              <!-- TMDb Rating + Popularity -->
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="rounded-2xl bg-surface-900 p-5 ring-1 ring-white/10">
                  <div class="text-sm font-semibold text-zinc-200">Rating</div>
                  <div class="mt-2 text-3xl font-bold text-zinc-100">{{ rating() }}</div>
                  <div class="mt-1 text-sm text-zinc-400">{{ m.vote_count }} votes</div>
                </div>
                <div class="rounded-2xl bg-surface-900 p-5 ring-1 ring-white/10">
                  <div class="text-sm font-semibold text-zinc-200">Popularity</div>
                  <div class="mt-2 text-3xl font-bold text-zinc-100">{{ popularity() }}</div>
                  <div class="mt-1 text-sm text-zinc-400">TMDb popularity score</div>
                </div>
              </div>

              <!-- Overview -->
              <div class="rounded-2xl bg-surface-900 p-6 ring-1 ring-white/10">
                <div class="text-base font-semibold text-zinc-100">Overview</div>
                <div class="mt-3 text-base leading-relaxed text-zinc-200">
                  {{ m.overview || 'No overview available.' }}
                </div>
              </div>

              <!-- Age rating (aligned with More info in the same column) -->
              <div class="rounded-2xl bg-surface-900 p-5 ring-1 ring-white/10">
                <div class="text-sm font-semibold text-zinc-200">Age rating</div>
                <div class="mt-2 flex items-center gap-3">
                  <img
                    [src]="adultBadgeSrc()"
                    [alt]="m.adult ? '18+' : 'All ages'"
                    class="h-12 w-12"
                  />
                  <div class="font-semibold text-zinc-50">
                    {{ m.adult ? '18+ · Adult content' : 'All ages' }}
                  </div>
                </div>
              </div>

              <!-- Genres -->
              <div class="rounded-2xl bg-surface-900 p-6 ring-1 ring-white/10">
                <div class="text-base font-semibold text-zinc-100">Genres</div>
                <div class="mt-3 flex flex-wrap gap-2">
                  @if (genreNames().length) {
                    @for (g of genreNames(); track g) {
                      <span class="rounded-full bg-white/5 px-3 py-1.5 text-sm text-zinc-200 ring-1 ring-white/10">
                        {{ g }}
                      </span>
                    }
                  } @else {
                    <span class="text-base text-zinc-400">—</span>
                  }
                </div>
              </div>

              <!-- Your rating & review -->
              <div class="rounded-2xl bg-surface-900 p-5 ring-1 ring-white/10">
                <div class="flex items-center justify-between gap-3">
                  <div class="text-sm font-semibold text-zinc-200">Your rating &amp; review</div>
                  <button
                    (click)="openRatingModal()"
                    class="rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-500 active:scale-[.98]"
                  >
                    {{ existingRating() ? 'Edit' : 'Rate this movie' }}
                  </button>
                </div>
                <div class="mt-3 flex items-center gap-1">
                  @for (star of stars; track star) {
                    <span
                      class="text-2xl leading-none transition-colors"
                      [class]="(existingRating() ?? 0) >= star ? 'text-yellow-400' : 'text-zinc-700'"
                    >★</span>
                  }
                  <span class="ml-2 text-sm text-zinc-400">
                    @if (existingRating(); as r) {
                      {{ ratingLabels[r] }}
                    } @else {
                      Not rated yet
                    }
                  </span>
                </div>
                @if (existingLiked() || existingDisliked()) {
                  <div class="mt-4 flex flex-col gap-2">
                    @if (existingLiked(); as liked) {
                      <div class="rounded-xl bg-black/30 p-3 ring-1 ring-white/5">
                        <div class="mb-1 text-[11px] font-semibold text-green-400">What I liked</div>
                        <div class="text-sm leading-relaxed text-zinc-200">{{ liked }}</div>
                      </div>
                    }
                    @if (existingDisliked(); as disliked) {
                      <div class="rounded-xl bg-black/30 p-3 ring-1 ring-white/5">
                        <div class="mb-1 text-[11px] font-semibold text-red-400">What I disliked</div>
                        <div class="text-sm leading-relaxed text-zinc-200">{{ disliked }}</div>
                      </div>
                    }
                  </div>
                }
              </div>

              <!-- More info -->
              <div class="rounded-2xl bg-surface-900 p-6 ring-1 ring-white/10">
                <div class="text-base font-semibold text-zinc-100">More info</div>
                <div class="mt-3 grid gap-3 sm:grid-cols-2">
                  <div class="rounded-xl bg-black/30 p-3 ring-1 ring-white/5">
                    <div class="text-[11px] font-semibold text-zinc-400">Original title</div>
                    <div class="mt-1 text-sm text-zinc-100">{{ m.original_title }}</div>
                  </div>
                  <div class="rounded-xl bg-black/30 p-3 ring-1 ring-white/5">
                    <div class="text-[11px] font-semibold text-zinc-400">Release date</div>
                    <div class="mt-1 text-sm text-zinc-100">{{ formattedReleaseDate() || '—' }}</div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </main>
      </div>

      <!-- ── Rating modal ── -->
      @if (showRatingModal()) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
          (click)="closeRatingModal()"
        >
          <div
            class="w-80 rounded-2xl bg-surface-900 p-6 shadow-lift ring-1 ring-white/10"
            (click)="$event.stopPropagation()"
          >
            <div class="text-lg font-bold text-zinc-100">Rate this movie</div>
            <div class="mt-0.5 truncate text-sm text-zinc-400">{{ m.title }}</div>

            <!-- Stars -->
            <div class="mt-5 flex items-center justify-center gap-3">
              @for (star of stars; track star) {
                <button
                  (click)="selectedStar.set(star)"
                  (mouseenter)="hoveredStar.set(star)"
                  (mouseleave)="hoveredStar.set(0)"
                  class="text-4xl leading-none transition-transform hover:scale-110 focus:outline-none"
                >
                  <span [class]="activeStar() >= star ? 'text-yellow-400' : 'text-zinc-600'">★</span>
                </button>
              }
            </div>

            <!-- Label -->
            <div class="mt-2 h-5 text-center text-sm text-zinc-400">
              {{ ratingLabels[activeStar()] ?? '' }}
            </div>

            <!-- Review fields -->
            <div class="mt-4 flex flex-col gap-3">
              <div>
                <label class="mb-1 block text-xs font-semibold text-green-400">What did you like?</label>
                <textarea
                  class="w-full resize-none rounded-xl bg-black/30 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  rows="2"
                  placeholder="Optional — what stood out?"
                  [ngModel]="likedText()"
                  (ngModelChange)="likedText.set($event)"
                ></textarea>
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-red-400">What did you dislike?</label>
                <textarea
                  class="w-full resize-none rounded-xl bg-black/30 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-red-500/50"
                  rows="2"
                  placeholder="Optional — anything that bothered you?"
                  [ngModel]="dislikedText()"
                  (ngModelChange)="dislikedText.set($event)"
                ></textarea>
              </div>
            </div>

            @if (ratingError(); as err) {
              <div class="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300 ring-1 ring-red-500/20">
                {{ err }}
              </div>
            }

            <!-- Actions -->
            <div class="mt-5 flex gap-2">
              <button
                (click)="closeRatingModal()"
                class="flex-1 rounded-xl bg-white/5 px-4 py-2 text-sm text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                (click)="submitRating()"
                [disabled]="!selectedStar() || ratingBusy()"
                class="flex-1 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {{ ratingBusy() ? 'Saving…' : 'Submit' }}
              </button>
            </div>
          </div>
        </div>
      }

    } @else {
      <div class="min-h-dvh">
        <div class="mx-auto flex max-w-2xl flex-col gap-3 px-4 py-12">
          <div class="text-xl font-bold text-zinc-100">No movie selected</div>
          <div class="text-sm text-zinc-400">Go back and pick a movie from search results.</div>
          <a
            routerLink="/"
            class="mt-2 inline-flex w-fit items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-zinc-50"
          >
            ← Back to search
          </a>
        </div>
      </div>
    }
  `,
})
export class MovieDetailsPageComponent {
  private readonly tmdb = inject(TmdbService);
  private readonly selection = inject(MovieSelectionStore);
  private readonly router = inject(Router);
  private readonly ratingService = inject(RatingService);

  readonly stars = [1, 2, 3, 4, 5];
  readonly ratingLabels: Record<number, string | undefined> = {
    1: 'Terrible',
    2: 'Bad',
    3: 'OK',
    4: 'Good',
    5: 'Excellent',
  };

  movie = computed(() => this.selection.selected());
  private readonly genresMap = signal<Map<number, string>>(new Map());

  posterUrl = computed(() => this.tmdb.posterUrl(this.movie()?.poster_path ?? null, 'w500'));

  releaseYear = computed(() => {
    const date = this.movie()?.release_date?.trim();
    if (!date) return null;
    return date.slice(0, 4);
  });

  formattedReleaseDate = computed(() => {
    const date = this.movie()?.release_date?.trim();
    if (!date) return null;
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return date;
    return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(parsed);
  });

  genreNames = computed(() => {
    const ids = this.movie()?.genre_ids ?? [];
    const map = this.genresMap();
    return ids.map((id) => map.get(id) ?? `Genre ${id}`);
  });

  genreLine = computed(() => this.genreNames().join(' · '));

  rating = computed(() => {
    const v = this.movie()?.vote_average ?? 0;
    return (Math.round(v * 10) / 10).toFixed(1);
  });

  popularity = computed(() => {
    const v = this.movie()?.popularity ?? 0;
    return (Math.round(v * 10) / 10).toFixed(1);
  });

  adultBadgeSrc = computed(() => (this.movie()?.adult ? '/adult-18plus.svg' : '/adult-allages.svg'));

  // ── Rating & review state ──
  existingRating = signal<number | null>(null);
  existingLiked = signal<string | null>(null);
  existingDisliked = signal<string | null>(null);
  showRatingModal = signal(false);
  selectedStar = signal(0);
  hoveredStar = signal(0);
  likedText = signal('');
  dislikedText = signal('');
  ratingBusy = signal(false);
  ratingError = signal<string | null>(null);

  activeStar = computed(() => this.hoveredStar() || this.selectedStar());

  openRatingModal() {
    this.selectedStar.set(this.existingRating() ?? 0);
    this.hoveredStar.set(0);
    this.likedText.set(this.existingLiked() ?? '');
    this.dislikedText.set(this.existingDisliked() ?? '');
    this.ratingError.set(null);
    this.showRatingModal.set(true);
  }

  closeRatingModal() {
    this.showRatingModal.set(false);
  }

  async submitRating() {
    const movie = this.movie();
    const star = this.selectedStar();
    if (!movie || !star) return;

    this.ratingBusy.set(true);
    this.ratingError.set(null);
    try {
      await this.ratingService.rateMovie(movie, star, this.likedText(), this.dislikedText());
      this.existingRating.set(star);
      this.existingLiked.set(this.likedText().trim() || null);
      this.existingDisliked.set(this.dislikedText().trim() || null);
      this.showRatingModal.set(false);
    } catch (e) {
      this.ratingError.set(e instanceof Error ? e.message : 'Failed to save rating. Please try again.');
    } finally {
      this.ratingBusy.set(false);
    }
  }

  constructor() {
    if (!this.selection.selected()) {
      queueMicrotask(() => this.router.navigateByUrl('/'));
    }

    this.tmdb
      .getMovieGenresMapCached()
      .pipe(
        takeUntilDestroyed(),
        catchError(() => of(new Map())),
      )
      .subscribe((m) => this.genresMap.set(m));

    // Load the current user's existing rating + review for this movie
    effect(() => {
      const id = this.movie()?.id;
      if (!id) return;
      this.ratingService.getUserReview(id).then((review) => {
        this.existingRating.set(review?.rating ?? null);
        this.existingLiked.set(review?.liked ?? null);
        this.existingDisliked.set(review?.disliked ?? null);
      }).catch(() => {});
    });
  }
}
