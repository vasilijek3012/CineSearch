import { Injectable, signal } from '@angular/core';

import { TmdbMovie } from '../tmdb/tmdb.types';

@Injectable({ providedIn: 'root' })
export class MovieSelectionStore {
  selected = signal<TmdbMovie | null>(null);
}

