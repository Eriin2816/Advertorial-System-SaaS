import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/server/db/client";
import { authConfig } from "./auth.config";
import { logger } from "@/server/lib/logger";
import "./types";

const credentialsSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(200),
});

/** Refresh role/org claims from the DB at most every 5 minutes. */
const REFRESH_INTERVAL_MS = 5 * 60_000;

async function primaryMembership(userId: string) {
  const rows = await db
    .select({
      orgId: schema.memberships.orgId,
      role: schema.memberships.role,
    })
    .from(schema.memberships)
    .where(eq(schema.memberships.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const email = parsed.data.email.toLowerCase().trim();

        const rows = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.email, email))
          .limit(1);
        const user = rows[0];
        // Constant-shape behavior: hash compare even when user is missing
        // to avoid trivially timing user existence.
        const hash =
          user?.passwordHash ??
          "$2a$12$C6UzMDM.H6dfI/f/IKcEeO7ZBpQ0Kx0uH1uGxkgDJ8sFkyKcOd8Ba";
        const ok = await bcrypt.compare(parsed.data.password, hash);
        if (!user || !user.passwordHash || !ok) return null;

        await db
          .update(schema.users)
          .set({ lastLoginAt: new Date() })
          .where(eq(schema.users.id, user.id));

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          tokenVersion: user.tokenVersion,
        } as { id: string; email: string; name: string; tokenVersion: number };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        // Fresh sign-in: embed identity + org claims.
        const membership = await primaryMembership(user.id);
        if (!membership) {
          logger.warn("sign-in without membership", { userId: user.id });
          return null;
        }
        token.userId = user.id;
        token.orgId = membership.orgId;
        token.role = membership.role;
        token.tokenVersion = (user as { tokenVersion?: number }).tokenVersion ?? 0;
        token.refreshedAt = Date.now();
        return token;
      }

      const age = Date.now() - (token.refreshedAt ?? 0);
      if (token.userId && age > REFRESH_INTERVAL_MS) {
        // Periodic re-validation: kill stale sessions after role changes.
        const rows = await db
          .select({ tokenVersion: schema.users.tokenVersion })
          .from(schema.users)
          .where(eq(schema.users.id, token.userId))
          .limit(1);
        const current = rows[0];
        if (!current || current.tokenVersion !== token.tokenVersion) return null;
        const membership = await primaryMembership(token.userId);
        if (!membership) return null;
        token.orgId = membership.orgId;
        token.role = membership.role;
        token.refreshedAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (token.userId) {
        session.user.id = token.userId;
        session.orgId = token.orgId as string;
        session.role = token.role!;
      }
      return session;
    },
  },
});
