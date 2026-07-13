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
    <div className="text-center">
      <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
        Welcome back
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-ink-soft">
        Sign in to your workspace to continue.
      </p>

      <div className="mt-9 rounded-2xl border border-white/10 bg-[#0c0f15]/70 p-6 text-left shadow-pop backdrop-blur-md sm:p-7">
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
