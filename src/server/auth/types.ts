import type { MemberRole } from "@/shared/types";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
    };
    orgId: string;
    role: MemberRole;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    orgId?: string;
    role?: MemberRole;
    tokenVersion?: number;
    refreshedAt?: number;
  }
}
