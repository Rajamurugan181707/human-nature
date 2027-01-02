import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import { validate, compute, CHALLENGES } from '../shared/engine.js';
import { store } from './store.js';

const app = express();
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '20kb' }));

// Anonymous profile: a random id generated in the browser. Not authentication - it only separates users' data.
const UID = /^[a-zA-Z0-9-]{16,64}$/;
app.use('/api/u/:uid', (req, res, next) => (UID.test(req.params.uid) ? next() : res.status(400).json({ error: 'Invalid user id' })));

app.get('/api/health', (_req, res) => res.json({ ok: true, store: store.name }));

// Assessments: server re-validates and re-computes so stored results always match the engine.
app.get('/api/u/:uid/assessments', async (req, res) => res.json(await store.list(req.params.uid, 'assessment')));
app.post('/api/u/:uid/assessments', async (req, res) => {
  const v = validate(req.body?.inputs);
  if (!v.ok) return res.status(422).json({ error: 'Invalid assessment', fields: v.errors });
  const id = crypto.randomUUID();
  const result = compute(v.clean);
  await store.put(req.params.uid, 'assessment', id, { inputs: v.clean, score: result.score, categories: result.categories, metrics: result.metrics });
  res.status(201).json({ id, score: result.score });
});
app.delete('/api/u/:uid/assessments/:id', async (req, res) => { await store.del(req.params.uid, 'assessment', req.params.id); res.status(204).end(); });

// Challenges: progress is days completed, capped at the challenge length.
app.get('/api/u/:uid/challenges', async (req, res) => res.json(await store.list(req.params.uid, 'challenge')));
app.put('/api/u/:uid/challenges/:id', async (req, res) => {
  const ch = CHALLENGES.find((c) => c.id === req.params.id);
  const d = Number(req.body?.daysDone);
  if (!ch || !Number.isFinite(d) || d < 0) return res.status(422).json({ error: 'Invalid challenge update' });
  const daysDone = Math.min(ch.days, Math.floor(d));
  const prev = (await store.list(req.params.uid, 'challenge')).find((c) => c.id === ch.id);
  await store.put(req.params.uid, 'challenge', ch.id, { daysDone, completedAt: daysDone >= ch.days ? prev?.completedAt || new Date().toISOString() : null });
  res.json({ id: ch.id, daysDone });
});

app.use((err, _req, res, _next) => { console.error(err); res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error' }); });

const port = process.env.PORT || 4000;
if (!process.env.VERCEL) app.listen(port, () => console.log(`HUMAN NATURE api on :${port} (${store.name})`));

export default app;
