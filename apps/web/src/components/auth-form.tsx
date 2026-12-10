"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { authClient } from "@/lib/auth-client";

type AuthMode = "sign-in" | "sign-up";

interface AuthFormProps {
  mode: AuthMode;
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSignUp = mode === "sign-up";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");

    try {
      const result = isSignUp
        ? await authClient.signUp.email({
            email,
            name,
            password,
          })
        : await authClient.signIn.email({
            email,
            password,
          });

      if (result.error) {
        setError(
          result.error.message ??
            (isSignUp
              ? "We couldn’t create your account."
              : "The email or password is incorrect."),
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(
        "The authentication service is unavailable. Check that the API and database are running, then try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-card" onSubmit={handleSubmit}>
      <Link className="back-link" href="/">
        ← Back home
      </Link>
      <h1>{isSignUp ? "Create your account" : "Welcome back"}</h1>
      <p>
        {isSignUp
          ? "Start asking better questions of your documents."
          : "Continue where you left off."}
      </p>

      {isSignUp ? (
        <label className="form-field">
          <span>Full name</span>
          <input
            autoComplete="name"
            name="name"
            placeholder="Alex Morgan"
            required
          />
        </label>
      ) : null}

      <label className="form-field">
        <span>Email address</span>
        <input
          autoComplete="email"
          name="email"
          placeholder="alex@company.com"
          required
          type="email"
        />
      </label>

      <label className="form-field">
        <span>Password</span>
        <input
          autoComplete={isSignUp ? "new-password" : "current-password"}
          minLength={8}
          name="password"
          placeholder="At least 8 characters"
          required
          type="password"
        />
      </label>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button
        className="button button-primary auth-submit"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting
          ? "Please wait…"
          : isSignUp
            ? "Create account"
            : "Sign in"}
      </button>

      <p className="auth-switch">
        {isSignUp ? "Already have an account?" : "New to ViralLens?"}{" "}
        <Link href={isSignUp ? "/sign-in" : "/sign-up"}>
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
