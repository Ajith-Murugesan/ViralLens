import Link from "next/link";

export default function Home() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            ✦
          </span>
          ViralLens
        </Link>
        <nav aria-label="Primary navigation">
          <Link className="text-link" href="/sign-in">
            Sign in
          </Link>
          <Link className="button button-primary" href="/sign-up">
            Get started
          </Link>
        </nav>
      </header>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Answers you can verify</p>
            <h1>
              Turn documents into <em>clear answers.</em>
            </h1>
            <p className="lede">
              Upload reports, contracts, or research. Ask natural questions
              and get grounded answers with page-level citations—not confident
              guesses.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/sign-up">
                Chat with your documents
              </Link>
              <Link className="button button-secondary" href="/sign-in">
                View demo account
              </Link>
            </div>
            <p className="trust-note">
              <span aria-hidden="true">✓</span> Your documents stay private.
              Embeddings are generated locally.
            </p>
          </div>
          <div className="answer-card" aria-label="Grounded answer preview">
            <div className="answer-card-header">
              <span>Quarterly performance</span>
              <span className="ready-badge">Ready</span>
            </div>
            <div className="question">
              What drove the increase in revenue this year?
            </div>
            <div className="answer">
              Revenue increased primarily because enterprise revenue grew 24%
              and subscription renewals improved to 93%.
              <div className="citations">
                <span>1 · Page 18</span>
                <span>2 · Page 22</span>
              </div>
            </div>
          </div>
        </section>
        <section className="principles" aria-label="How ViralLens works">
          <article>
            <span>01</span>
            <h2>Upload securely</h2>
            <p>PDF, DOCX, and TXT files stay isolated to your account.</p>
          </article>
          <article>
            <span>02</span>
            <h2>Ask naturally</h2>
            <p>Semantic and keyword retrieval find the strongest evidence.</p>
          </article>
          <article>
            <span>03</span>
            <h2>Verify every answer</h2>
            <p>Open the supporting page, excerpt, and stable source ID.</p>
          </article>
        </section>
      </main>
    </div>
  );
}
