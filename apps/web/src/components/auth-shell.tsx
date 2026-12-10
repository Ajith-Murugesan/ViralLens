import type { ReactNode } from "react";

import Link from "next/link";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="auth-shell">
      <aside className="auth-aside">
        <Link className="brand brand-light" href="/">
          <span className="brand-mark" aria-hidden="true">
            ✦
          </span>
          ViralLens
        </Link>
        <div>
          <blockquote>
            “A trustworthy answer is more important than an answer to every
            question.”
          </blockquote>
          <p>Every response is tied to evidence in your active documents.</p>
        </div>
        <small>Private by design · Citation-first · Version aware</small>
      </aside>
      <section className="auth-main">{children}</section>
    </main>
  );
}
