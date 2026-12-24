import { createApp, openStore } from './app.ts';
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '127.0.0.1';
const origin = process.env.PUBLIC_URL || 'http://127.0.0.1:' + port;
if (host !== '127.0.0.1' && !origin.startsWith('https://'))
  throw Error('Set PUBLIC_URL to the public HTTPS origin');
const db = openStore(process.env.DB_PATH || 'spendlens.sqlite');
const server = createApp(db, { ...process.env, PUBLIC_URL: origin });
server.listen(port, host, () => console.log('SpendLens running at ' + origin));
