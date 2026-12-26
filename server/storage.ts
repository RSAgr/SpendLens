import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';

type Param = string | number;
type Row = Record<string, unknown>;
interface Connection {
  one(sql: string, ...args: Param[]): Promise<Row | undefined>;
  close(): Promise<void>;
}
export type Store = Connection & { salt: string };

// SQL is static. Each ? is one parameter in occurrence order, never interpolated data.
export async function openStore(
  options: { url: string; schema?: string } | { path: string },
): Promise<Store> {
  let db: Connection;
  let identity = 'INTEGER PRIMARY KEY';
  if ('url' in options) {
    const pool = new Pool({
      connectionString: options.url,
      options: options.schema ? '-c search_path=' + options.schema : undefined,
      connectionTimeoutMillis: 5000,
      statement_timeout: 5000,
    });
    pool.on('error', () => console.error('Idle PostgreSQL connection lost'));
    db = {
      async one(sql, ...args) {
        let index = 0;
        return (
          await pool.query(
            sql.replaceAll('?', () => '$' + ++index),
            args,
          )
        ).rows[0];
      },
      close: () => pool.end(),
    };
    identity = 'BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY';
  } else {
    const sqlite = new DatabaseSync(options.path);
    sqlite.exec('PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;');
    db = {
      async one(sql, ...args) {
        return sqlite.prepare(sql).get(...args);
      },
      async close() {
        sqlite.close();
      },
    };
  }
  try {
    await db.one(
      'CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,n INTEGER NOT NULL,expires BIGINT NOT NULL)',
    );
    await db.one(
      'CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, snapshot TEXT NOT NULL, created BIGINT NOT NULL)',
    );
    await db.one(`CREATE TABLE IF NOT EXISTS leads(id ${identity}, report TEXT REFERENCES reports(id),
      email TEXT, company TEXT, role TEXT, band TEXT, intent TEXT, delivered INTEGER DEFAULT 0, created BIGINT)`);
    await db.one('CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    await db.one(
      'INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO NOTHING',
      'salt',
      randomBytes(32).toString('hex'),
    );
    const salt = (await db.one("SELECT value FROM settings WHERE key='salt'"))?.value;
    if (typeof salt !== 'string' || !salt) throw Error('Missing client salt');
    return { ...db, salt };
  } catch (error) {
    await db.close();
    throw error;
  }
}

// One conditional write. A failed provider call still consumes its reservation.
export async function allow(db: Store, scope: string, max: number, seconds: number, now = Date.now()) {
  if (max < 1) return false;
  const period = seconds * 1000;
  const bucket = Math.floor(now / period);
  return Boolean(
    await db.one(
      `INSERT INTO limits VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET n=limits.n+1 WHERE limits.n < ? RETURNING n`,
      scope + ':' + bucket,
      (bucket + 1) * period,
      max,
    ),
  );
}
