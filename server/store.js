// One tiny document store, two backends. DATABASE_URL set -> PostgreSQL (Supabase works too);
// otherwise a local JSON file so the app runs with zero setup.
// shortcut: the JSON file is single-process and unindexed; use DATABASE_URL for anything shared.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// on Vercel the filesystem is read-only except tmp, and tmp is wiped between invocations: set DATABASE_URL for real persistence
const FILE = process.env.VERCEL ? path.join(os.tmpdir(), 'human-nature.json') : path.join(path.dirname(fileURLToPath(import.meta.url)), 'data.json');

async function pgStore(url) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url, ssl: url.includes('supabase') ? { rejectUnauthorized: false } : undefined });
  await pool.query(`CREATE TABLE IF NOT EXISTS docs (
    uid text NOT NULL, kind text NOT NULL, id text NOT NULL, data jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (uid, kind, id))`);
  return {
    name: 'postgres',
    async list(uid, kind) { return (await pool.query('SELECT id, data, created_at FROM docs WHERE uid=$1 AND kind=$2 ORDER BY created_at', [uid, kind])).rows.map((r) => ({ id: r.id, createdAt: r.created_at, ...r.data })); },
    async put(uid, kind, id, data) { await pool.query('INSERT INTO docs(uid,kind,id,data) VALUES($1,$2,$3,$4) ON CONFLICT (uid,kind,id) DO UPDATE SET data=$4', [uid, kind, id, data]); },
    async del(uid, kind, id) { await pool.query('DELETE FROM docs WHERE uid=$1 AND kind=$2 AND id=$3', [uid, kind, id]); },
  };
}

function fileStore() {
  const read = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {});
  const write = (db) => fs.writeFileSync(FILE, JSON.stringify(db));
  return {
    name: 'json-file',
    async list(uid, kind) { return Object.entries(read()[`${uid}/${kind}`] || {}).map(([id, v]) => ({ id, createdAt: v.createdAt, ...v.data })); },
    async put(uid, kind, id, data) { const db = read(), k = `${uid}/${kind}`; db[k] ||= {}; db[k][id] = { createdAt: db[k][id]?.createdAt || new Date().toISOString(), data }; write(db); },
    async del(uid, kind, id) { const db = read(), k = `${uid}/${kind}`; if (db[k]) { delete db[k][id]; write(db); } },
  };
}

export const store = process.env.DATABASE_URL ? await pgStore(process.env.DATABASE_URL) : fileStore();
