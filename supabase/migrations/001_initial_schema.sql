-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- All tables live in the "public" schema so PostgREST exposes them without extra config.

-- ─────────────────────────────────────────────
-- public.user_profiles   (mirrors Users.Users)
-- Populated automatically via the trigger below on every new sign-up.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_profiles_select" ON public.user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "user_profiles_insert" ON public.user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "user_profiles_update" ON public.user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- Trigger: auto-insert a row whenever a new auth user registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─────────────────────────────────────────────
-- public.movies   (mirrors Movies.Movies)
-- One row per film (unique on tmdb_id).
-- Inserted only when the first user rates that film.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.movies (
  id             SERIAL PRIMARY KEY,
  tmdb_id        INTEGER UNIQUE NOT NULL,
  title          TEXT NOT NULL,
  original_title TEXT,
  poster_path    TEXT,
  release_date   TEXT,
  adult          BOOLEAN DEFAULT false,
  inserted_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "movies_select" ON public.movies
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "movies_insert" ON public.movies
  FOR INSERT TO authenticated WITH CHECK (true);

-- ─────────────────────────────────────────────
-- public.movie_ratings   (mirrors Users.MovieRating)
-- One row per (user, movie) pair; updated on re-rate.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.movie_ratings (
  id         SERIAL PRIMARY KEY,
  user_id    UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE NOT NULL,
  movie_id   INTEGER REFERENCES public.movies(id) ON DELETE CASCADE NOT NULL,
  rating     SMALLINT CHECK (rating BETWEEN 1 AND 5) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (user_id, movie_id)
);

ALTER TABLE public.movie_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "movie_ratings_select" ON public.movie_ratings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "movie_ratings_insert" ON public.movie_ratings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "movie_ratings_update" ON public.movie_ratings
  FOR UPDATE USING (auth.uid() = user_id);
