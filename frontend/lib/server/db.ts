import { Pool, PoolClient, types } from "pg";
import { sqliteExec, sqliteQuery } from "./sqlite_fallback";

// Timestamps are stored as naive UTC (Python utcnow()). Parse them as raw
// strings and expose ISO-like "YYYY-MM-DDTHH:MM:SS" so JSON output matches
// FastAPI/Pydantic serialization of naive datetimes exactly, regardless of
// the server's local timezone (Netlify=UTC, dev machines may differ).
types.setTypeParser(1114, (val: string) => val.replace(" ", "T"));
types.setTypeParser(1184, (val: string) => val.replace(" ", "T"));

let pool: Pool | null = null;

function hasPostgresUrl(): boolean {
  const url = (process.env.DATABASE_URL || "").trim();
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function getPool(): Pool {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    pool = new Pool({
      connectionString: url,
      ssl: url.includes("localhost") || url.includes("127.0.0.1") ? undefined : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
  }
  return pool;
}

export async function q<T = any>(text: string, params: any[] = []): Promise<T[]> {
  if (!hasPostgresUrl()) {
    return sqliteQuery<T>(text, params);
  }
  const res = await getPool().query(text, params);
  return res.rows as T[];
}

export async function one<T = any>(text: string, params: any[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows.length ? rows[0] : null;
}

export async function exec(text: string, params: any[] = []): Promise<number> {
  if (!hasPostgresUrl()) {
    return sqliteExec(text, params);
  }
  const res = await getPool().query(text, params);
  return res.rowCount ?? 0;
}

export async function withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  if (!hasPostgresUrl()) {
    await sqliteExec("BEGIN");
    const client = {
      query: async (text: string, params: any[] = []) => {
        const isSelectOrReturning = /^\s*(SELECT|WITH)\b|\bRETURNING\b/i.test(text);
        if (isSelectOrReturning) {
          const rows = await sqliteQuery(text, params);
          return { rows, rowCount: rows.length };
        }
        const rowCount = await sqliteExec(text, params);
        return { rows: [], rowCount };
      },
    } as unknown as PoolClient;
    try {
      const out = await fn(client);
      await sqliteExec("COMMIT");
      return out;
    } catch (e) {
      await sqliteExec("ROLLBACK");
      throw e;
    }
  }

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

// Naive-UTC timestamp helpers matching Python datetime.utcnow() serialization.
export function nowUtc(): string {
  return new Date().toISOString().slice(0, 19);
}

export function plusMinutes(base: Date | string, minutes: number): string {
  const d = typeof base === "string" ? new Date(base + "Z") : base;
  return new Date(d.getTime() + minutes * 60_000).toISOString().slice(0, 19);
}

export function plusSeconds(base: Date | string, seconds: number): string {
  const d = typeof base === "string" ? new Date(base + "Z") : base;
  return new Date(d.getTime() + seconds * 1000).toISOString().slice(0, 19);
}

// Seconds from now until a naive-UTC timestamp, clamped at 0 (RescueClock).
export function secondsRemaining(deadline: string | null | undefined): number {
  if (!deadline) return 0;
  const ms = new Date(deadline + "Z").getTime() - Date.now();
  return Math.max(0, Math.floor(ms / 1000));
}
