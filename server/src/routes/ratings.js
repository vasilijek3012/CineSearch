import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { userSupabase } from '../services/supabase.js';

const router = Router();
router.use(requireAuth);

/** GET /api/ratings/mine — all movies the user has rated, newest first */
router.get('/mine', async (req, res) => {
  try {
    const db = userSupabase(req.accessToken);

    const { data, error } = await db
      .from('movie_ratings')
      .select(`
        rating,
        liked,
        disliked,
        movies (
          id,
          tmdb_id,
          title,
          original_title,
          poster_path,
          release_date,
          adult
        )
      `)
      .order('id', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/** GET /api/ratings/movie/:tmdbId — user's rating for one movie */
router.get('/movie/:tmdbId', async (req, res) => {
  try {
    const tmdbId = Number(req.params.tmdbId);
    if (!Number.isFinite(tmdbId)) return res.status(400).json({ error: 'Invalid TMDb ID' });

    const db = userSupabase(req.accessToken);

    const { data: movieRow } = await db
      .from('movies')
      .select('id')
      .eq('tmdb_id', tmdbId)
      .maybeSingle();

    if (!movieRow) return res.json({ rating: null });

    const { data } = await db
      .from('movie_ratings')
      .select('rating, liked, disliked')
      .eq('movie_id', movieRow.id)
      .maybeSingle();

    res.json({
      rating: data?.rating ?? null,
      liked: data?.liked ?? null,
      disliked: data?.disliked ?? null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/** POST /api/ratings — upsert a rating + review */
router.post('/', async (req, res) => {
  try {
    const { movie, rating, liked, disliked } = req.body;
    if (!movie?.id || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'movie and rating (1-5) are required' });
    }

    const db = userSupabase(req.accessToken);
    const userId = req.user.id;

    await db
      .from('user_profiles')
      .upsert({ id: userId, email: req.user.email ?? '' }, { onConflict: 'id', ignoreDuplicates: true });

    const movieId = await findOrCreateMovie(db, movie);

    const { error } = await db
      .from('movie_ratings')
      .upsert(
        {
          user_id: userId,
          movie_id: movieId,
          rating,
          liked: liked?.trim() || null,
          disliked: disliked?.trim() || null,
        },
        { onConflict: 'user_id,movie_id' },
      );

    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function findOrCreateMovie(db, movie) {
  const { data: existing } = await db
    .from('movies')
    .select('id')
    .eq('tmdb_id', movie.id)
    .maybeSingle();

  if (existing) return existing.id;

  const { data: inserted, error } = await db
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
    if (error.code === '23505') {
      const { data: retry } = await db.from('movies').select('id').eq('tmdb_id', movie.id).single();
      return retry.id;
    }
    throw error;
  }

  return inserted.id;
}

export default router;
