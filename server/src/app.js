import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import moviesRouter from './routes/movies.js';
import ratingsRouter from './routes/ratings.js';

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:4200' }));
app.use(express.json());

app.use('/api/movies', moviesRouter);
app.use('/api/ratings', ratingsRouter);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => console.log(`[server] http://localhost:${PORT}`));
