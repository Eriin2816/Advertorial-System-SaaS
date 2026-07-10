import { NextResponse } from "next/server";
import {
  getRunningExperimentByToken,
  pickWeightedVariant,
} from "@/server/services/experiments";
import { NotFoundError } from "@/server/lib/errors";

export const runtime = "nodejs";

/**
 * Experiment entry point: assigns a variant (sticky via cookie, weighted on
 * first visit) and redirects to the variant render page. The public URL to
 * put behind ads/links is /preview/x/<token>.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  let experiment, variants;
  try {
    ({ experiment, variants } = await getRunningExperimentByToken(token));
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json(
        { error: "Experiment not found or not running." },
        { status: 404 },
      );
    }
    throw err;
  }

  const url = new URL(req.url);
  const cookieName = `da_x_${experiment.id.slice(0, 8)}`;
  const cookieHeader = req.headers.get("cookie") ?? "";
  const existing = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${cookieName}=`))
    ?.split("=")[1];

  const assigned =
    variants.find((v) => v.label === existing) ?? pickWeightedVariant(variants);

  const res = NextResponse.redirect(
    new URL(`/preview/x/${token}/${assigned.label}`, url.origin),
    307,
  );
  res.cookies.set(cookieName, assigned.label, {
    maxAge: 60 * 60 * 24 * 90, // 90 days — sticky for the experiment's life
    sameSite: "lax",
    path: "/preview/x",
  });
  return res;
}
