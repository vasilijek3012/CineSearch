import { Component, computed, inject, input, output } from '@angular/core';

import { TmdbService } from '../tmdb/tmdb.service';
import { TmdbMovie } from '../tmdb/tmdb.types';

@Component({
  selector: 'cs-movie-card',
  standalone: true,
  template: `
    <button
      type="button"
      class="group relative w-full overflow-hidden rounded-xl bg-surface-850 shadow-sm ring-1 ring-white/5 transition hover:-translate-y-0.5 hover:bg-surface-800 hover:shadow-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
      (click)="select.emit(movie())"
    >
      <div class="relative aspect-[2/3] w-full bg-surface-900">
        @if (posterUrl(); as url) {
          <img
            [src]="url"
            [alt]="movie().title"
            class="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        } @else {
          <div class="flex h-full w-full items-center justify-center text-xs text-zinc-400">
            No poster
          </div>
        }

        <div class="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/10 to-transparent"></div>
      </div>

      <div class="flex flex-col gap-1 p-3 text-left">
        <div class="line-clamp-2 text-sm font-semibold text-zinc-100">
          {{ movie().title }}
        </div>

        <div class="flex items-center justify-between text-xs text-zinc-400">
          <span>
            {{ releaseYear() || '—' }}
          </span>
          <span class="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 ring-1 ring-white/10">
            <span class="text-[10px] text-zinc-300">TMDb</span>
            <span class="font-semibold text-zinc-100">{{ rating() }}</span>
          </span>
        </div>
      </div>
    </button>
  `,
})
export class MovieCardComponent {
  private readonly tmdb = inject(TmdbService);

  movie = input.required<TmdbMovie>();
  select = output<TmdbMovie>();

  posterUrl = computed(() => this.tmdb.posterUrl(this.movie().poster_path, 'w342'));

  releaseYear = computed(() => {
    const date = this.movie().release_date?.trim();
    if (!date) return null;
    return date.slice(0, 4);
  });

  rating = computed(() => {
    const v = this.movie().vote_average ?? 0;
    return (Math.round(v * 10) / 10).toFixed(1);
  });
}

