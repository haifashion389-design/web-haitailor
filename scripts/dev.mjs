import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import worker from '../dist/server/index.js';
import { consultationTable, consultations, isConsultationRoute } from '../server/consultations.js';

const localOwner = 'owner@example.test';
const database = new DatabaseSync(':memory:');
database.exec(await readFile('drizzle/0000_catalog.sql', 'utf8'));
database.exec(consultationTable);
const bucket = new Map();

const env = {
  CATALOG_ADMIN_EMAIL: localOwner,
  DB: {
    prepare(sql) {
      const statement = database.prepare(sql);
      const bind = (...params) => ({
        all: async () => ({ results: statement.all(...params) }),
        first: async () => statement.get(...params) ?? null,
        run: async () => ({ meta: { changes: statement.run(...params).changes } }),
      });
      return { ...bind(), bind };
    },
  },
  BUCKET: {
    put: async (key, stream) => bucket.set(key, await new Response(stream).arrayBuffer()),
    get: async (key) => bucket.has(key) ? { body: bucket.get(key) } : null,
    delete: async (key) => bucket.delete(key),
  },
};

const port = Number(process.env.PORT || 4173);
createServer(async (incoming, outgoing) => {
  const { method, url } = incoming;
  const headers = new Headers(incoming.headers);
  // Only the local preview supplies a fictional identity. Production uses Sites headers.
  headers.set('oai-authenticated-user-email', localOwner);
  headers.set('oai-authenticated-user-id', 'local-preview-owner');
  const body = method === 'GET' || method === 'HEAD' ? undefined : Readable.toWeb(incoming);
  const origin = `http://${headers.get('host')}`;
  const request = new Request(new URL(url, origin), { method, headers, body, duplex: 'half' });

  try {
    const result = isConsultationRoute(new URL(request.url).pathname)
      ? await consultations(request, { db: env.DB, authorized: true, sendEmail: async () => {} })
      : await worker.fetch(request, env);
    outgoing.writeHead(result.status, Object.fromEntries(result.headers));
    if (method === 'HEAD' || !result.body) outgoing.end();
    else await pipeline(Readable.fromWeb(result.body), outgoing);
  } catch {
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end();
  }
}).listen(port, '127.0.0.1', () => console.log(`HAI Tailor preview running on port ${port}`));
