# HUMAN NATURE

Sustainability assessment, what-if simulation and projection. React + Vite + Tailwind + Framer Motion + Recharts, Express API.

## Run

```
cd server && npm install && npm start     # API on :4000
cd client && npm install && npm run dev   # site on http://localhost:5173
node shared/engine.test.mjs               # engine self-check
```

Storage: set `DATABASE_URL` (PostgreSQL or Supabase) before `npm start` to use Postgres (table `docs` is created automatically). Without it, data is kept in `server/data.json`.

## Layout

- `shared/engine.js` - all calculations (score, carbon, scenarios, recommendations, projection, challenges). No UI code. Every factor and bound is documented in this file.
- `server/` - validation, per-user assessment history and challenge progress.
- `client/` - pages in `src/pages`, shared pieces in `src/components/ui.jsx`.

## Known limits

- Users are anonymous: a random id kept in the browser separates data. There is no login.
- Emission factors are rounded published averages (global grid, UK DEFRA, Scarborough 2014); they vary by country and year.
- Category weights, normalisation bounds, the 90-day habit ramp and the ±15% uncertainty are stated assumptions, not scientific constants.
