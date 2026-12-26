import { createApp } from './app.ts';
import { openStore } from './storage.ts';
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '127.0.0.1';
const deployed = host !== '127.0.0.1' || process.env.NODE_ENV === 'production';
const origin = process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:' + port;
const parsed = new URL(origin);
if (
  deployed &&
  (parsed.protocol !== 'https:' ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash)
)
  throw Error('Set PUBLIC_URL to the public HTTPS origin');
const url = process.env.DATABASE_URL;
if (!url && deployed) throw Error('PostgreSQL DATABASE_URL required outside local development');
const db = await openStore(url ? { url } : { path: process.env.DB_PATH || 'spendlens.sqlite' });
console.log(url ? 'Using PostgreSQL' : 'Using local SQLite');
const server = createApp(db, { ...process.env, PUBLIC_URL: origin });
server.listen(port, host, () => console.log('SpendLens running at ' + origin));
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.close(() => void db.close()));
