import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import path from "node:path";
import fs from "node:fs";
import * as schema from "./schema";

/**
 * Postgres-first, dual-driver client:
 *  - DATABASE_URL=postgres://…  → node-postgres pool (Supabase/RDS/…)
 *  - unset or pglite://<dir>    → embedded PGlite (real Postgres, WASM) for local dev
 * Schema + migrations are identical for both. Both drivers expose the same
 * Drizzle API, so we type the handle once as NodePgDatabase.
 */
export type Db = NodePgDatabase<typeof schema>;

const PGLITE_DEFAULT_DIR = ".data/pg";

function createDb(): { db: Db; kind: "postgres" | "pglite" } {
  const url = process.env.DATABASE_URL ?? "";
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
    const pool = new Pool({ connectionString: url, max: 10 });
    return { db: drizzleNodePg(pool, { schema }), kind: "postgres" };
  }
  const dir = url.startsWith("pglite://")
    ? url.slice("pglite://".length)
    : PGLITE_DEFAULT_DIR;
  const abs = path.resolve(process.cwd(), dir);
  fs.mkdirSync(abs, { recursive: true });
  const pglite = new PGlite(abs);
  return {
    db: drizzlePglite(pglite, { schema }) as unknown as Db,
    kind: "pglite",
  };
}

// Singleton across Next.js HMR reloads (PGlite allows a single connection).
const globalForDb = globalThis as unknown as {
  __db?: { db: Db; kind: "postgres" | "pglite" };
};

const handle = globalForDb.__db ?? createDb();
if (process.env.NODE_ENV !== "production") globalForDb.__db = handle;

export const db = handle.db;
export const dbKind = handle.kind;
export { schema };
