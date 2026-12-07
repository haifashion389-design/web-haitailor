import { readFile } from 'node:fs/promises';
import catalog from '../vercel-data/catalog.json' with { type: 'json' };
import { consultationTable } from './consultations.js';

const snapshot = new Map(catalog.map((product) => [product.id, product]));
const snapshotImages = new Map(catalog.filter(({ image_key }) => image_key).map(({ id, image_key }) => [
  image_key, new URL(`../vercel-data/images/${id}.jpg`, import.meta.url),
]));
const orderedSnapshot = [...catalog].sort((a, b) => a.created_at - b.created_at || a.id.localeCompare(b.id));
const seedProduct = `INSERT INTO catalog
  (id, category, name, description, price, visible, image_key, revision, created_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING`;

async function snapshotImage(key) {
  const file = snapshotImages.get(key);
  return file ? { body: await readFile(file) } : null;
}

const readOnly = {
  DB: {
    prepare() {
      return {
        all: async () => ({ results: orderedSnapshot }),
        bind: (id) => ({ first: async () => snapshot.get(id) ?? null }),
      };
    },
  },
  BUCKET: { get: snapshotImage },
};

async function connect(connectionString) {
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(connectionString, { fullResults: true });
  const migration = await readFile(new URL('../drizzle/0000_catalog.sql', import.meta.url), 'utf8');
  await sql.transaction([
    sql.query('SELECT pg_advisory_xact_lock(721186389)'),
    sql.query(migration.replace('CREATE TABLE catalog', 'CREATE TABLE IF NOT EXISTS catalog').replace('created_at INTEGER', 'created_at BIGINT')),
    sql.query('CREATE TABLE IF NOT EXISTS catalog_images (key TEXT PRIMARY KEY, data BYTEA NOT NULL)'),
    sql.query(consultationTable),
    ...catalog.map(({ id, category, name, description, price, visible, image_key, revision, created_at }) =>
      sql.query(seedProduct, [id, category, name, description, price, visible, image_key, revision, created_at])),
  ]);

  return {
    DB: {
      prepare(statement) {
        let position = 0;
        const query = statement.replace(/\?/g, () => `$${++position}`);
        const bind = (...parameters) => ({
          all: async () => ({ results: (await sql.query(query, parameters)).rows }),
          first: async () => (await sql.query(query, parameters)).rows[0] ?? null,
          run: async () => ({ meta: { changes: (await sql.query(query, parameters)).rowCount } }),
        });
        return { ...bind(), bind };
      },
    },
    BUCKET: {
      async put(key, stream) {
        const bytes = Buffer.from(await new Response(stream).arrayBuffer());
        await sql.query('INSERT INTO catalog_images (key, data) VALUES ($1, $2)', [key, bytes]);
      },
      async get(key) {
        const { rows } = await sql.query('SELECT data FROM catalog_images WHERE key = $1', [key]);
        return rows.length ? { body: rows[0].data } : snapshotImage(key);
      },
      async delete(key) {
        await sql.query('DELETE FROM catalog_images WHERE key = $1', [key]);
      },
    },
  };
}

let storage;

export function getStorage() {
  if (!process.env.DATABASE_URL) return readOnly;
  storage ??= connect(process.env.DATABASE_URL).catch((error) => {
    storage = undefined;
    throw error;
  });
  return storage;
}
