import "./load-env";
import path from "node:path";

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");

  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new Pool({ connectionString: url, max: 1 });
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder });
    await pool.end();
    console.log("✓ migrations applied (postgres)");
  } else {
    const dir = url.startsWith("pglite://")
      ? url.slice("pglite://".length)
      : ".data/pg";
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const fs = await import("node:fs");
    const abs = path.resolve(process.cwd(), dir);
    fs.mkdirSync(abs, { recursive: true });
    const client = new PGlite(abs);
    const db = drizzle(client);
    await migrate(db, { migrationsFolder });
    await client.close();
    console.log(`✓ migrations applied (pglite @ ${dir})`);
  }
}

main().catch((err) => {
  console.error("migration failed:", err);
  process.exit(1);
});
