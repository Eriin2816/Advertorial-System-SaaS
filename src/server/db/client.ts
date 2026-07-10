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
 *
 * Initialization is lazy (first query, not import) so build-time prerender
 * workers never open the single-process PGlite data directory.
 */
export type Db = NodePgDatabase<typeof schema>;

const PGLITE_DEFAULT_DIR = ".data/pg";

type Handle = { db: Db; kind: "postgres" | "pglite" };

function createDb(): Handle {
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
const globalForDb = globalThis as unknown as { __db?: Handle };

function getHandle(): Handle {
  if (!globalForDb.__db) globalForDb.__db = createDb();
  return globalForDb.__db;
}

export const db: Db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    const real = getHandle().db as unknown as Record<PropertyKey, unknown>;
    const value = Reflect.get(real, prop, receiver);
    return typeof value === "function" ? (value as CallableFunction).bind(real) : value;
  },
});

export function getDbKind(): "postgres" | "pglite" {
  return getHandle().kind;
}

export { schema };
