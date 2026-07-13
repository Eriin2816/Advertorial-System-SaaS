import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create workspace" };

export default function RegisterPage() {
  return (
    <div className="text-center">
      <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
        Create your workspace
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-ink-soft">
        You&apos;ll be the super admin of a new organization.
      </p>

      <div className="mt-9 rounded-2xl border border-white/10 bg-[#0c0f15]/70 p-6 text-left shadow-pop backdrop-blur-md sm:p-7">
        <RegisterForm />
      </div>

      <p className="mt-6 text-[13px] text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-accent-strong hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
