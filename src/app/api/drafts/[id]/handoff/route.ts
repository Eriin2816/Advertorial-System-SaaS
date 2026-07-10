import { NextResponse } from "next/server";
import { getCtxOrThrow } from "@/server/auth/session";
import { buildHandoffPackage } from "@/server/services/handoff";
import { toUserMessage, AppError } from "@/server/lib/errors";

export const runtime = "nodejs";

/** Download the design handoff package for a draft (json or markdown). */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await getCtxOrThrow();
    const { id } = await params;
    const url = new URL(req.url);
    const format = url.searchParams.get("format") === "md" ? "md" : "json";
    const versionParam = url.searchParams.get("v");
    const version = versionParam ? Number(versionParam) : undefined;

    const { pkg, markdown, filenameBase } = await buildHandoffPackage(
      ctx,
      id,
      Number.isFinite(version) ? version : undefined,
    );

    if (format === "md") {
      return new NextResponse(markdown, {
        headers: {
          "content-type": "text/markdown; charset=utf-8",
          "content-disposition": `attachment; filename="${filenameBase}.md"`,
        },
      });
    }
    return new NextResponse(JSON.stringify(pkg, null, 2), {
      headers: {
        "content-type": "application/json",
        "content-disposition": `attachment; filename="${filenameBase}.json"`,
      },
    });
  } catch (err) {
    const status = err instanceof AppError ? err.status : 500;
    return NextResponse.json({ error: toUserMessage(err) }, { status });
  }
}
