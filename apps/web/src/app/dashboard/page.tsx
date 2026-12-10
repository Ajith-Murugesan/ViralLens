"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { authClient } from "@/lib/auth-client";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/sign-in");
    }
  }, [isPending, router, session]);

  async function signOut() {
    await authClient.signOut();
    router.replace("/sign-in");
    router.refresh();
  }

  if (isPending || !session) {
    return (
      <main className="session-loading" aria-live="polite">
        <span className="loading-mark" aria-hidden="true">
          ✦
        </span>
        <p>Loading your private workspace…</p>
      </main>
    );
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <a className="brand brand-light" href="/dashboard">
          <span className="brand-mark" aria-hidden="true">
            ✦
          </span>
          ViralLens
        </a>
        <nav aria-label="Workspace navigation">
          <a className="dashboard-nav-active" href="/dashboard">
            Overview
          </a>
          <span>Documents</span>
          <span>Conversations</span>
        </nav>
        <div className="dashboard-user">
          <span className="user-avatar">
            {session.user.name
              .split(/\s+/)
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </span>
          <span>
            <strong>{session.user.name}</strong>
            <small>{session.user.email}</small>
          </span>
        </div>
      </aside>
      <main className="dashboard-main">
        <header>
          <span>Private workspace</span>
          <button className="button button-secondary" onClick={signOut}>
            Sign out
          </button>
        </header>
        <section className="dashboard-welcome">
          <p className="eyebrow">Authentication complete</p>
          <h1>Welcome, {session.user.name.split(" ")[0]}.</h1>
          <p>
            Your account and secure session are ready. Document upload and
            retrieval are the next implementation step.
          </p>
          <div className="foundation-status">
            <span>✓ PostgreSQL-backed account</span>
            <span>✓ Secure HTTP-only session</span>
            <span>✓ Protected dashboard route</span>
          </div>
        </section>
      </main>
    </div>
  );
}
