"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn } from "@/server/auth";
import { registerUserWithOrg, acceptInvitation } from "@/server/services/orgs";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";
import { toUserMessage } from "@/server/lib/errors";
import { logger } from "@/server/lib/logger";

export type FormState = { error?: string } | undefined;

const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(200);

async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

const loginSchema = z.object({
  email: z.string().email("Enter a valid email.").max(320),
  password: z.string().min(1, "Enter your password.").max(200),
});

export async function loginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  let nextPath = "/";
  try {
    checkRateLimit(`login:${await clientIp()}`, RATE_LIMITS.login);
    const parsed = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0].message };
    }
    const rawNext = String(formData.get("next") ?? "/");
    // Only allow same-app relative paths to prevent open redirects.
    nextPath = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    logger.error("login failed", { err: String(err) });
    return { error: toUserMessage(err) };
  }
  redirect(nextPath);
}

const registerSchema = z.object({
  name: z.string().min(1, "Enter your name.").max(120),
  email: z.string().email("Enter a valid email.").max(320),
  password: passwordSchema,
  orgName: z.string().min(2, "Enter a workspace name.").max(120),
});

export async function registerAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    checkRateLimit(`register:${await clientIp()}`, RATE_LIMITS.register);
    const parsed = registerSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      orgName: formData.get("orgName"),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0].message };
    }
    await registerUserWithOrg(parsed.data);
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Account created but sign-in failed — try logging in." };
    }
    return { error: toUserMessage(err) };
  }
  redirect("/");
}

const acceptInviteSchema = z.object({
  token: z.string().min(10).max(200),
  name: z.string().min(1, "Enter your name.").max(120),
  password: passwordSchema,
});

export async function acceptInviteAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  let email = "";
  try {
    checkRateLimit(`invite:${await clientIp()}`, RATE_LIMITS.register);
    const parsed = acceptInviteSchema.safeParse({
      token: formData.get("token"),
      name: formData.get("name"),
      password: formData.get("password"),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0].message };
    }
    const result = await acceptInvitation(parsed.data.token, {
      name: parsed.data.name,
      password: parsed.data.password,
    });
    email = result.email;
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Invitation accepted — sign in with your new account." };
    }
    return { error: toUserMessage(err) };
  }
  redirect("/");
}
