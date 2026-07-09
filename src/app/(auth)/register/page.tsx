import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create workspace" };

export default function RegisterPage() {
  return (
    <div>
      <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
        Create your workspace
      </h2>
      <p className="mt-1 text-sm text-muted">
        You&apos;ll be the super admin of a new organization.
      </p>
      <div className="mt-8">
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
