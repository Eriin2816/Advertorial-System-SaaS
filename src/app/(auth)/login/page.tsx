import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div>
      <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
        Welcome back
      </h2>
      <p className="mt-1 text-sm text-muted">
        Sign in to your workspace to continue.
      </p>
      <div className="mt-8">
        <LoginForm next={next} />
      </div>
      <p className="mt-6 text-[13px] text-muted">
        New here?{" "}
        <Link
          href="/register"
          className="font-medium text-accent-strong hover:underline"
        >
          Create a workspace
        </Link>
      </p>
    </div>
  );
}
