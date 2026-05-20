import { Router } from 'express';
import * as tmdb from '../services/tmdb.js';

const router = Router();

router.get('/popular', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    res.json(await tmdb.getPopularMovies(page));
  } catch (err) {
    res.status(err.status ?? 502).json({ error: err.message });
  }
});

router.get('/search', async (req, res) => {
  try {
    const query = req.query.query?.trim();
    if (!query) return res.status(400).json({ error: 'query is required' });
    res.json(await tmdb.searchMovies(query));
  } catch (err) {
    res.status(err.status ?? 502).json({ error: err.message });
  }
});

router.get('/genres', async (req, res) => {
  try {
    res.json(await tmdb.getGenres());
  } catch (err) {
    res.status(err.status ?? 502).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid movie ID' });
    res.json(await tmdb.getMovieDetails(id));
  } catch (err) {
    res.status(err.status ?? 502).json({ error: err.message });
  }
});

export default router;
