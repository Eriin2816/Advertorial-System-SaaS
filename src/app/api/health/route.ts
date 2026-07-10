import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db, getDbKind } from "@/server/db/client";

export const runtime = "nodejs";

/** Health check: DB reachability + integration config presence. No secrets. */
export async function GET() {
  let dbOk = false;
  try {
    await db.execute(sql`SELECT 1`);
    dbOk = true;
  } catch {
    dbOk = false;
  }

  const body = {
    status: dbOk ? "ok" : "degraded",
    db: { ok: dbOk, driver: getDbKind() },
    integrations: {
      anthropicEnvKey: Boolean(process.env.ANTHROPIC_API_KEY),
      slackEnvToken: Boolean(process.env.SLACK_BOT_TOKEN),
      slackSigningSecret: Boolean(process.env.SLACK_SIGNING_SECRET),
    },
    time: new Date().toISOString(),
  };
  return NextResponse.json(body, { status: dbOk ? 200 : 503 });
}
