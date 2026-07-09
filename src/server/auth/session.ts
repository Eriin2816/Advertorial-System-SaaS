import { redirect } from "next/navigation";
import { auth } from "./index";
import type { AuthCtx } from "./permissions";
import { UnauthorizedError } from "@/server/lib/errors";

/** For pages/layouts: redirect to login when unauthenticated. */
export async function requireCtx(): Promise<AuthCtx> {
  const session = await auth();
  if (!session?.user?.id || !session.orgId) redirect("/login");
  return {
    userId: session.user.id,
    orgId: session.orgId,
    role: session.role,
    email: session.user.email ?? "",
    name: session.user.name ?? "",
  };
}

/** For API routes/server actions: throw instead of redirecting. */
export async function getCtxOrThrow(): Promise<AuthCtx> {
  const session = await auth();
  if (!session?.user?.id || !session.orgId) throw new UnauthorizedError();
  return {
    userId: session.user.id,
    orgId: session.orgId,
    role: session.role,
    email: session.user.email ?? "",
    name: session.user.name ?? "",
  };
}
