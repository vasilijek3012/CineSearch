# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

**Angular frontend** (run from project root):
```bash
npm start          # Generate env then serve with ng serve (proxies /api → localhost:3000)
npm run build      # Generate env then production build
npm run watch      # Generate env then build --watch (development)
ng test            # Run tests with Vitest
```

**Express backend** (run from project root so dotenv finds `.env`):
```bash
node server/src/app.js          # Production
node --watch server/src/app.js  # Dev (auto-restart on changes, Node 18+)
```

`npm start` / `npm run build` both run `node scripts/set-env.js` first — this reads `.env` and writes `src/environments/environment.ts`. **Never edit that file directly.**

## Environment Setup

Create a `.env` file at the project root with:
```
TMDB_API_KEY=
TMDB_READ_ACCESS_TOKEN=
SUPABASE_URL=
SUPABASE_ANON_KEY=
```

Both the Angular `set-env.js` script and the Express server load from this same root `.env` file.

## Architecture

**CineSearch** is a dark-themed movie search app. Users authenticate via Supabase, search/browse TMDb movies, and persist 1–5 star ratings to a Supabase PostgreSQL database.

**Stack:** Angular 21 (standalone components + signals) · Express 4 (Node.js backend) · Tailwind CSS 3 · RxJS 7 · Supabase (auth + DB) · Vitest

### Backend (`server/`)

Express monolith. All external API secrets stay here — the frontend never sees TMDb keys.

```
server/src/
├── app.js                  # Entry point, mounts routers, starts server on :3000
├── middleware/auth.js       # requireAuth: validates Supabase JWT via getUser()
├── routes/movies.js         # GET /api/movies/popular|search|genres|:id → proxies TMDb
├── routes/ratings.js        # GET/POST /api/ratings/* → Supabase (auth-guarded)
└── services/
    ├── tmdb.js              # fetch wrapper around TMDb REST API
    └── supabase.js          # adminSupabase() for JWT validation, userSupabase(token) for RLS queries
```

`userSupabase(token)` creates a client with the user's JWT so Supabase RLS applies automatically — no manual `user_id` filtering needed in route handlers.

### Frontend (`src/`)

Angular frontend talks only to `/api/*`. In dev, `proxy.conf.json` forwards `/api` to `http://localhost:3000`.

All routes are lazy-loaded and protected by `authGuard` (except `/auth/*`):

| Route | Component |
|---|---|
| `/auth/sign-in` | `src/app/auth/sign-in/` |
| `/auth/sign-up` | `src/app/auth/sign-up/` |
| `/` | `src/app/movies/movie-search-page.component.ts` |
| `/movie/:id` | `src/app/movies/movie-details-page.component.ts` |
| `/my-ratings` | `src/app/movies/my-ratings-page.component.ts` |

```
src/app/
├── auth/         # Sign-in/up pages, AuthService, authGuard, supabase.client.ts
├── core/         # auth.interceptor.ts — injects Bearer token on all /api requests
├── movies/       # Search, details, my-ratings pages; MovieSelectionStore; RatingService (exposes UserMovieReview type, getUserReview())
├── tmdb/         # TmdbService (calls /api/movies/*), TMDb types, posterUrl/backdropUrl helpers
├── ui/           # Shared UI components (spinner, etc.)
├── app.config.ts # Root providers (HttpClient + authInterceptor, Router)
└── app.routes.ts # Route definitions
```

### State & Auth Flow

- **Signals** throughout — no NgRx.
- `AuthService` holds the current user as a signal; still talks to Supabase directly (auth SDK, not REST).
- `auth.interceptor.ts` reads `supabase.auth.getSession()` and adds `Authorization: Bearer` to every `/api/*` request automatically.
- `MovieSelectionStore` passes the selected `TmdbMovie` from search/ratings → details page.
- `TmdbService` caches `getMovieDetailsCached()` and `getMovieGenresMapCached()` with RxJS `shareReplay`.

### Data Layer (Supabase tables)

- `user_profiles` — mirrors `auth.users`, auto-created by DB trigger
- `movies` — one row per film keyed on `tmdb_id` (unique constraint; concurrent inserts handled via `23505` retry)
- `movie_ratings` — one row per `(user_id, movie_id)`; columns: `rating` (1–5), `liked` (text, nullable), `disliked` (text, nullable); RLS restricts to owner

### Angular Conventions

- **Standalone components only** — no NgModules.
- Component selector prefix: `cs-` (e.g., `cs-movie-card`).
- Inline templates (no separate `.html` files).
- Use `takeUntilDestroyed()` for RxJS subscriptions inside components.
- Search input uses 300 ms debounce + `distinctUntilChanged()` + `switchMap`.

### Styling

Tailwind CSS with a custom dark palette (`surface-950` → `surface-700`) defined in `tailwind.config.js`. Global styles and Tailwind directives are in `src/styles.css`. Prettier is configured with 100-char line width and single quotes (`.prettierrc`).
