const app = document.querySelector("#app");
const portal = document.querySelector("#portal");
const toastRegion = document.querySelector("#toast-region");

const state = {
  authenticated: false,
  filter: "all",
  modal: null,
  source: null,
  uploading: false,
  selectedFile: null,
  typing: false,
  menuOpen: false,
  profile: {
    name: "Alex Morgan",
    email: "alex@company.com",
  },
  documents: [
    {
      id: "financial-report",
      name: "FY 2026 Financial Report",
      type: "PDF",
      size: "4.8 MB",
      pages: 84,
      status: "active",
      statusLabel: "Ready",
      progress: 100,
      version: 2,
      updated: "Today, 9:42 AM",
      chunks: 216,
      extraction: "Native text",
      versions: [
        { number: 2, state: "Active", date: "Dec 10, 2026", size: "4.8 MB" },
        { number: 1, state: "Superseded", date: "Nov 18, 2026", size: "4.3 MB" },
      ],
    },
    {
      id: "research-notes",
      name: "AI Research Notes",
      type: "DOCX",
      size: "1.2 MB",
      pages: 32,
      status: "processing",
      statusLabel: "Embedding",
      progress: 72,
      version: 1,
      updated: "3 min ago",
      chunks: 0,
      extraction: "DOCX text",
      versions: [{ number: 1, state: "Processing", date: "Dec 10, 2026", size: "1.2 MB" }],
    },
    {
      id: "scanned-contract",
      name: "Vendor Agreement — Acme",
      type: "PDF",
      size: "8.1 MB",
      pages: 19,
      status: "failed",
      statusLabel: "OCR failed",
      progress: 38,
      version: 1,
      updated: "Yesterday",
      chunks: 0,
      extraction: "Scanned / OCR",
      versions: [{ number: 1, state: "Failed", date: "Dec 9, 2026", size: "8.1 MB" }],
    },
  ],
  conversations: [
    {
      id: "quarterly-performance",
      title: "Quarterly performance summary",
      documentId: "financial-report",
      updated: "12 minutes ago",
      messages: [
        {
          role: "user",
          text: "What drove the increase in revenue this year?",
        },
        {
          role: "assistant",
          text:
            "Revenue increased primarily because of growth in the enterprise segment and stronger subscription renewals. Enterprise revenue rose 24% year over year, while the renewal rate improved from 88% to 93%. The report also notes that international expansion contributed 7 percentage points to total growth.",
          citations: ["revenue", "retention"],
          note: "This answer is grounded in 2 passages from the active document version.",
        },
        {
          role: "user",
          text: "Were operating costs affected?",
        },
        {
          role: "assistant",
          text:
            "Yes. Operating expenses increased 11%, mainly due to research and development hiring and the opening of two regional offices. However, the operating margin still improved by 2.4 percentage points because revenue grew faster than expenses.",
          citations: ["costs"],
          note: "This answer is grounded in 1 passage from the active document version.",
        },
      ],
    },
    {
      id: "risk-factors",
      title: "Risk factors in the annual report",
      documentId: "financial-report",
      updated: "Yesterday",
      messages: [
        { role: "user", text: "What are the largest reported risks?" },
        {
          role: "assistant",
          text:
            "The report emphasizes customer concentration, foreign exchange exposure, and dependence on two major cloud infrastructure providers.",
          citations: ["risks"],
          note: "This answer is grounded in 1 passage from the active document version.",
        },
      ],
    },
  ],
  citations: {
    revenue: {
      number: 1,
      document: "FY 2026 Financial Report",
      page: 18,
      excerpt:
        "Enterprise segment revenue increased by 24% compared with the prior fiscal year. International expansion accounted for approximately seven percentage points of total consolidated revenue growth.",
      id: "chunk_81f7a2 · v2 · p18",
    },
    retention: {
      number: 2,
      document: "FY 2026 Financial Report",
      page: 22,
      excerpt:
        "Subscription renewal performance strengthened during the period, with gross renewal rate increasing from 88% in FY 2025 to 93% in FY 2026.",
      id: "chunk_b013c9 · v2 · p22",
    },
    costs: {
      number: 1,
      document: "FY 2026 Financial Report",
      page: 41,
      excerpt:
        "Operating expenses increased 11%, primarily reflecting research and development headcount and costs associated with two new regional offices. Operating margin improved 2.4 percentage points.",
      id: "chunk_4de191 · v2 · p41",
    },
    risks: {
      number: 1,
      document: "FY 2026 Financial Report",
      page: 67,
      excerpt:
        "Principal risks include concentration among the ten largest customers, volatility in foreign exchange rates, and reliance on two primary cloud infrastructure providers.",
      id: "chunk_dad822 · v2 · p67",
    },
  },
};

const icons = {
  sparkles:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.1 3.4a5 5 0 0 0 3.2 3.2L20 11l-3.7 1.4a5 5 0 0 0-3.2 3.2L12 19l-1.1-3.4a5 5 0 0 0-3.2-3.2L4 11l3.7-1.4a5 5 0 0 0 3.2-3.2L12 3Z"/><path d="m19 3 .3 1a2 2 0 0 0 1.2 1.2l1 .3-1 .4a2 2 0 0 0-1.2 1.2l-.3.9-.3-.9a2 2 0 0 0-1.2-1.2l-1-.4 1-.3A2 2 0 0 0 18.7 4l.3-1Z"/></svg>',
  home:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></svg>',
  file:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>',
  chat:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8M8 13h5"/></svg>',
  plus:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  upload:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
  shield:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>',
  search:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  bell:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>',
  more:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
  arrow:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  trash:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 11v6M14 11v6"/></svg>',
  refresh:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6v5h-5"/><path d="M4 18v-5h5"/><path d="M18.5 9A7 7 0 0 0 6 6.5L4 9M5.5 15A7 7 0 0 0 18 17.5l2-2.5"/></svg>',
  close:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  send:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
  info:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg>',
  check:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
  menu:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  logout:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M14 3h7v18h-7"/></svg>',
};

function routeTo(path) {
  state.modal = null;
  state.source = null;
  state.menuOpen = false;
  document.body.classList.remove("menu-open");
  location.hash = path;
}

function currentRoute() {
  return location.hash.replace(/^#/, "") || "/";
}

function brand() {
  return `<a class="brand" href="#/" data-route="/" aria-label="ViralLens home">
    <span class="brand-mark">${icons.sparkles}</span><span>ViralLens</span>
  </a>`;
}

function publicHeader() {
  return `<header class="public-header">
    ${brand()}
    <nav class="public-nav" aria-label="Public navigation">
      <button class="btn btn-quiet" data-scroll="principles">How it works</button>
      <button class="btn btn-quiet" data-route="/sign-in">Sign in</button>
      <button class="btn btn-primary" data-route="/sign-up">Get started ${icons.arrow}</button>
    </nav>
  </header>`;
}

function landingView() {
  return `<div class="landing">
    ${publicHeader()}
    <main id="main-content">
      <section class="hero">
        <div>
          <span class="eyebrow">Answers you can verify</span>
          <h1>Turn documents into <em>clear answers.</em></h1>
          <p class="hero-copy">Upload reports, contracts, or research. Ask natural questions and get grounded answers with page-level citations—not confident guesses.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-route="/sign-up">Chat with your documents ${icons.arrow}</button>
            <button class="btn btn-secondary" data-route="/sign-in">View demo account</button>
          </div>
          <div class="trust-note">${icons.shield}<span>Your documents stay private. Embeddings are generated locally.</span></div>
        </div>
        <div class="hero-product" aria-label="Product preview">
          <div class="product-window">
            <div class="window-bar"><span class="window-dot"></span><span class="window-dot"></span><span class="window-dot"></span><span class="window-title">ViralLens / Quarterly performance</span></div>
            <div class="product-body">
              <div class="product-mini-nav"><div class="mini-nav-line active"></div><div class="mini-nav-line"></div><div class="mini-nav-line"></div><div class="mini-nav-line"></div></div>
              <div class="product-chat">
                <h3>Quarterly performance</h3>
                <div class="mock-message user">What drove the increase in revenue this year?</div>
                <div class="mock-message">Revenue increased primarily because enterprise revenue grew 24% and subscription renewals improved to 93%.
                  <div class="mock-citations"><span class="mock-cite">1 · Page 18</span><span class="mock-cite">2 · Page 22</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section class="principles" id="principles">
        <div class="principle-grid">
          <article class="principle"><span class="principle-number">01</span><h2>Upload securely</h2><p>PDF, DOCX, and TXT files are isolated to your account and processed privately.</p></article>
          <article class="principle"><span class="principle-number">02</span><h2>Ask naturally</h2><p>Use everyday language. ViralLens searches meaning and exact terms together.</p></article>
          <article class="principle"><span class="principle-number">03</span><h2>Verify every answer</h2><p>Open the supporting page and excerpt. If evidence is weak, ViralLens says so.</p></article>
        </div>
      </section>
    </main>
  </div>`;
}

function authView(mode) {
  const isSignUp = mode === "sign-up";
  return `<main class="auth-shell" id="main-content">
    <aside class="auth-aside">
      ${brand()}
      <div class="auth-quote">
        <blockquote>“A trustworthy answer is more important than an answer to every question.”</blockquote>
        <p>Every response is tied to evidence in your active documents.</p>
      </div>
      <span class="muted">Private by design · Citation-first · Version aware</span>
    </aside>
    <section class="auth-main">
      <form class="auth-card" data-form="${mode}" novalidate>
        <button type="button" class="btn btn-quiet btn-sm" data-route="/" style="margin-bottom:28px">${icons.back} Back home</button>
        <h1>${isSignUp ? "Create your account" : "Welcome back"}</h1>
        <p>${isSignUp ? "Start asking better questions of your documents." : "Continue where you left off."}</p>
        ${isSignUp ? `<div class="field"><label for="name">Full name</label><input id="name" name="name" autocomplete="name" placeholder="Alex Morgan" required /><p class="field-error" hidden>Please enter your name.</p></div>` : ""}
        <div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="email" placeholder="alex@company.com" value="${isSignUp ? "" : "alex@company.com"}" required /><p class="field-error" hidden>Enter a valid email address.</p></div>
        <div class="field">
          <div class="field-row"><label for="password">Password</label>${!isSignUp ? `<button type="button" class="text-link" data-action="forgot-password">Forgot password?</button>` : ""}</div>
          <input id="password" name="password" type="password" autocomplete="${isSignUp ? "new-password" : "current-password"}" placeholder="${isSignUp ? "At least 8 characters" : "••••••••••"}" value="${isSignUp ? "" : "password123"}" minlength="8" required />
          <p class="field-error" hidden>Password must be at least 8 characters.</p>
        </div>
        ${isSignUp ? `<label class="check-row"><input type="checkbox" name="terms" required /><span>I agree to the Terms of Service and acknowledge the Privacy Policy.</span></label>` : ""}
        <button class="btn btn-primary auth-submit" type="submit">${isSignUp ? "Create account" : "Sign in"} ${icons.arrow}</button>
        <p class="auth-switch">${isSignUp ? "Already have an account?" : "New to ViralLens?"} <button type="button" class="text-link" data-route="/${isSignUp ? "sign-in" : "sign-up"}">${isSignUp ? "Sign in" : "Create an account"}</button></p>
      </form>
    </section>
  </main>`;
}

function sidebar(active) {
  const initials = state.profile.name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return `<aside class="sidebar" aria-label="Application navigation">
    ${brand()}
    <nav class="sidebar-nav">
      <button class="nav-item ${active === "dashboard" ? "active" : ""}" data-route="/dashboard">${icons.home}<span>Overview</span></button>
      <button class="nav-item ${active === "documents" ? "active" : ""}" data-route="/documents">${icons.file}<span>Documents</span><span class="nav-badge">${state.documents.length}</span></button>
      <button class="nav-item ${active === "conversations" ? "active" : ""}" data-route="/conversations">${icons.chat}<span>Conversations</span><span class="nav-badge">${state.conversations.length}</span></button>
      <span class="nav-section-label">Workspace</span>
      <button class="nav-item" data-modal="upload">${icons.plus}<span>Upload document</span></button>
    </nav>
    <div class="sidebar-foot">
      <button class="nav-item" data-action="show-help">${icons.info}<span>Help & guidance</span></button>
      <div class="user-chip"><button class="profile-trigger" data-route="/profile" aria-label="Open profile settings"><span class="avatar">${initials}</span><span class="user-meta"><strong>${escapeHtml(state.profile.name)}</strong><span>${escapeHtml(state.profile.email)}</span></span></button><button class="btn btn-quiet btn-icon" data-action="logout" aria-label="Sign out">${icons.logout}</button></div>
    </div>
  </aside>`;
}

function mobileHeader(title) {
  return `<header class="mobile-header">
    <button class="btn btn-quiet btn-icon" data-action="toggle-menu" aria-label="Open menu">${icons.menu}</button>
    <strong>${title}</strong>
    <button class="btn btn-quiet btn-icon" data-modal="upload" aria-label="Upload document">${icons.plus}</button>
  </header>`;
}

function topbar(label, parent = "Workspace") {
  return `<header class="app-topbar">
    <div class="breadcrumbs"><span>${parent}</span><span>/</span><strong>${label}</strong></div>
    <div class="topbar-actions">
      <button class="btn btn-quiet btn-icon" data-action="search" aria-label="Search">${icons.search}</button>
      <button class="btn btn-quiet btn-icon" data-action="notifications" aria-label="Notifications">${icons.bell}</button>
      <button class="btn btn-primary btn-sm" data-modal="upload">${icons.plus} Upload</button>
    </div>
  </header>`;
}

function appFrame(content, options = {}) {
  const { active = "dashboard", title = "Overview", parent = "Workspace" } = options;
  return `<div class="app-shell">
    ${sidebar(active)}
    <div class="app-main">
      ${mobileHeader(title)}
      ${topbar(title, parent)}
      ${content}
    </div>
  </div>`;
}

function documentRow(doc) {
  return `<article class="document-row" data-status="${doc.status}">
    <span class="file-icon">${doc.type}</span>
    <div class="document-name"><button data-route="/documents/${doc.id}">${doc.name}</button><span>${doc.size} · Version ${doc.version}</span></div>
    <div class="document-status"><span class="status status-${doc.status}">${doc.statusLabel}</span></div>
    <span class="muted document-date">${doc.updated}</span>
    <div class="row-actions">
      ${doc.status === "active" ? `<button class="btn btn-quiet btn-icon" data-action="chat-doc" data-id="${doc.id}" aria-label="Chat with ${doc.name}">${icons.chat}</button>` : ""}
      ${doc.status === "failed" ? `<button class="btn btn-quiet btn-icon" data-action="retry" data-id="${doc.id}" aria-label="Retry ${doc.name}">${icons.refresh}</button>` : ""}
      <button class="btn btn-quiet btn-icon" data-route="/documents/${doc.id}" aria-label="View ${doc.name}">${icons.more}</button>
    </div>
  </article>`;
}

function dashboardView() {
  const filtered = state.filter === "all" ? state.documents : state.documents.filter((doc) => doc.status === state.filter);
  const rows = filtered.map(documentRow).join("");
  const content = `<main class="page" id="main-content">
    <div class="page-header">
      <div><span class="eyebrow">Your knowledge workspace</span><h1>Good evening, Alex.</h1><p>Pick up a conversation or bring in something new.</p></div>
      <div class="header-actions"><button class="btn btn-secondary" data-action="new-chat">${icons.chat} New chat</button><button class="btn btn-primary" data-modal="upload">${icons.upload} Upload document</button></div>
    </div>
    <section class="stat-grid" aria-label="Workspace summary">
      <article class="stat-card"><span>Ready documents</span><strong>${state.documents.filter((d) => d.status === "active").length}</strong></article>
      <article class="stat-card"><span>In progress</span><strong>${state.documents.filter((d) => d.status === "processing").length}</strong></article>
      <article class="stat-card"><span>Conversations</span><strong>${state.conversations.length}</strong></article>
    </section>
    <div class="content-grid">
      <section class="panel">
        <div class="panel-header"><div><h2>Your documents</h2><p>Only ready documents can be used in chat.</p></div>
          <div class="filter-bar" aria-label="Filter documents">
            <button class="filter-chip ${state.filter === "all" ? "active" : ""}" data-filter="all">All</button>
            <button class="filter-chip ${state.filter === "active" ? "active" : ""}" data-filter="active">Ready</button>
            <button class="filter-chip ${state.filter === "processing" ? "active" : ""}" data-filter="processing">Processing</button>
            <button class="filter-chip ${state.filter === "failed" ? "active" : ""}" data-filter="failed">Needs attention</button>
          </div>
        </div>
        <div class="document-list">${rows || `<div class="empty-state"><div class="empty-icon">${icons.file}</div><h3>No matching documents</h3><p>Try a different filter or upload a new document.</p><button class="btn btn-primary" data-modal="upload">${icons.upload} Upload</button></div>`}</div>
      </section>
      <aside class="content-side">
        <section class="panel">
          <div class="panel-header"><div><h2>Recent conversations</h2><p>Continue where you left off.</p></div></div>
          <div class="recent-list">${state.conversations.map((conversation) => `<button class="recent-item" data-route="/conversations/${conversation.id}"><strong>${conversation.title}</strong><span>${conversation.updated} · ${findDocument(conversation.documentId)?.name || "Document removed"}</span></button>`).join("")}</div>
        </section>
        <section class="trust-card">${icons.shield}<strong>Evidence before answers.</strong><p>ViralLens will tell you when your documents do not contain enough information to answer confidently.</p></section>
      </aside>
    </div>
  </main>`;
  return appFrame(content, { active: "dashboard", title: "Overview" });
}

function documentsView() {
  const filtered = state.filter === "all" ? state.documents : state.documents.filter((doc) => doc.status === state.filter);
  const content = `<main class="page page-narrow" id="main-content">
    <div class="page-header">
      <div><span class="eyebrow">Document library</span><h1>Your documents</h1><p>Manage active versions, processing, and secure deletion.</p></div>
      <div class="header-actions"><button class="btn btn-primary" data-modal="upload">${icons.upload} Upload document</button></div>
    </div>
    <section class="panel">
      <div class="panel-header"><div><h2>All files</h2><p>${state.documents.length} documents in your private workspace.</p></div>
        <div class="filter-bar" aria-label="Filter documents">
          <button class="filter-chip ${state.filter === "all" ? "active" : ""}" data-filter="all">All</button>
          <button class="filter-chip ${state.filter === "active" ? "active" : ""}" data-filter="active">Ready</button>
          <button class="filter-chip ${state.filter === "processing" ? "active" : ""}" data-filter="processing">Processing</button>
          <button class="filter-chip ${state.filter === "failed" ? "active" : ""}" data-filter="failed">Needs attention</button>
        </div>
      </div>
      <div class="document-list">${filtered.map(documentRow).join("") || `<div class="empty-state"><div class="empty-icon">${icons.file}</div><h3>No matching documents</h3><p>Try another filter or upload something new.</p><button class="btn btn-primary" data-modal="upload">${icons.upload} Upload</button></div>`}</div>
    </section>
  </main>`;
  return appFrame(content, { active: "documents", title: "Documents" });
}

function conversationsView() {
  const cards = state.conversations.map((conversation) => {
    const doc = findDocument(conversation.documentId);
    return `<article class="document-row">
      <span class="file-icon">${icons.chat}</span>
      <div class="document-name"><button data-route="/conversations/${conversation.id}">${conversation.title}</button><span>${doc?.name || "Document removed"} · Active version only</span></div>
      <span class="status status-active">Grounded</span>
      <span class="muted document-date">${conversation.updated}</span>
      <div class="row-actions"><button class="btn btn-quiet btn-icon" data-route="/conversations/${conversation.id}" aria-label="Open ${conversation.title}">${icons.arrow}</button></div>
    </article>`;
  }).join("");
  const content = `<main class="page page-narrow" id="main-content">
    <div class="page-header">
      <div><span class="eyebrow">Saved history</span><h1>Conversations</h1><p>Return to previous questions and their validated sources.</p></div>
      <div class="header-actions"><button class="btn btn-primary" data-action="new-chat">${icons.plus} New conversation</button></div>
    </div>
    <section class="panel">
      <div class="panel-header"><div><h2>Recent conversations</h2><p>History is visible only to your account.</p></div></div>
      <div class="document-list">${cards || `<div class="empty-state"><div class="empty-icon">${icons.chat}</div><h3>No conversations yet</h3><p>Choose a ready document and ask your first question.</p><button class="btn btn-primary" data-action="new-chat">${icons.chat} Start a conversation</button></div>`}</div>
    </section>
  </main>`;
  return appFrame(content, { active: "conversations", title: "Conversations" });
}

function profileView() {
  const initials = state.profile.name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const content = `<main class="page page-narrow" id="main-content">
    <div class="page-header">
      <div><span class="eyebrow">Account settings</span><h1>Your profile</h1><p>Manage your personal information, security, and workspace preferences.</p></div>
      <div class="header-actions"><button class="btn btn-secondary" data-action="logout">${icons.logout} Sign out</button></div>
    </div>
    <div class="detail-layout">
      <div>
        <section class="panel">
          <div class="panel-header"><div><h2>Personal information</h2><p>This information identifies your private workspace.</p></div></div>
          <form class="profile-form" data-form="profile">
            <div class="profile-avatar-row"><span class="avatar profile-avatar">${initials}</span><div><strong>Profile photo</strong><p class="form-help">Image uploads are represented in the production UI.</p></div><button type="button" class="btn btn-secondary btn-sm" data-action="change-avatar">Change photo</button></div>
            <div class="profile-fields">
              <div class="field"><label for="profile-name">Full name</label><input id="profile-name" name="name" value="${escapeHtml(state.profile.name)}" required /></div>
              <div class="field"><label for="profile-email">Email address</label><input id="profile-email" name="email" type="email" value="${escapeHtml(state.profile.email)}" required /></div>
            </div>
            <div class="profile-actions"><button class="btn btn-primary" type="submit">Save changes</button></div>
          </form>
        </section>
        <section class="panel" style="margin-top:20px">
          <div class="panel-header"><div><h2>Security</h2><p>Protect access to your documents and conversations.</p></div></div>
          <div class="settings-list">
            <div class="setting-row"><div><strong>Password</strong><span>Last changed 42 days ago</span></div><button class="btn btn-secondary btn-sm" data-action="change-password">Change password</button></div>
            <div class="setting-row"><div><strong>Active session</strong><span>VS Code · macOS · Current session</span></div><span class="status status-active">Active</span></div>
          </div>
        </section>
      </div>
      <aside>
        <section class="panel">
          <div class="panel-header"><h2>Workspace</h2></div>
          <div class="meta-list">
            <div class="meta-row"><span>Documents</span><strong>${state.documents.length}</strong></div>
            <div class="meta-row"><span>Conversations</span><strong>${state.conversations.length}</strong></div>
            <div class="meta-row"><span>Member since</span><strong>Dec 2026</strong></div>
            <div class="meta-row"><span>Plan</span><strong>MVP workspace</strong></div>
          </div>
        </section>
        <section class="trust-card">${icons.shield}<strong>Your workspace is private.</strong><p>Documents and conversations are isolated to your authenticated account.</p></section>
      </aside>
    </div>
  </main>`;
  return appFrame(content, { title: "Profile", parent: "Account" });
}

function findDocument(id) {
  return state.documents.find((doc) => doc.id === id);
}

function findConversation(id) {
  return state.conversations.find((conversation) => conversation.id === id);
}

function documentDetailView(id) {
  const doc = findDocument(id);
  if (!doc) return notFoundView();
  const processingVersion = doc.versions.find((version) => version.state === "Processing");
  const processInfo = processingVersion
    ? `<div class="processing-card"><div class="processing-head"><span>${doc.status === "active" ? `Processing version ${processingVersion.number} · Current version remains active` : "Generating local embeddings"}</span><span>${doc.pendingProgress || doc.progress}%</span></div><div class="progress"><span style="width:${doc.pendingProgress || doc.progress}%"></span></div><p>You can leave this page. We’ll update the status automatically.</p></div>`
    : doc.status === "failed"
      ? `<div class="alert alert-danger">${icons.info}<div><strong>We couldn’t read several scanned pages.</strong><br />No active version was changed. Retry OCR or upload a clearer file.</div></div>`
      : "";
  const content = `<main class="page page-narrow" id="main-content">
    <button class="btn btn-quiet btn-sm" data-route="/dashboard" style="margin-bottom:18px">${icons.back} All documents</button>
    <section class="detail-hero">
      <span class="file-icon">${doc.type}</span>
      <div class="detail-title"><span class="status status-${doc.status}">${doc.statusLabel}</span><h1>${doc.name}</h1><p>${doc.type} · ${doc.size} · Uploaded ${doc.updated}</p></div>
      ${doc.status === "active" ? `<button class="btn btn-primary" data-action="chat-doc" data-id="${doc.id}">${icons.chat} Chat with document</button>` : doc.status === "failed" ? `<button class="btn btn-primary" data-action="retry" data-id="${doc.id}">${icons.refresh} Retry processing</button>` : `<button class="btn btn-secondary" disabled>${icons.chat} Available when ready</button>`}
    </section>
    <div class="detail-layout">
      <div>
        ${processInfo}
        <section class="panel" style="margin-top:${processInfo ? "20px" : "0"}">
          <div class="panel-header"><div><h2>Version history</h2><p>A new version becomes active only after successful processing.</p></div><button class="btn btn-secondary btn-sm" data-modal="replace" data-id="${doc.id}">${icons.refresh} Replace document</button></div>
          <div class="version-list">${doc.versions.map((version) => `<article class="version-item ${version.state === "Active" ? "active" : ""}"><div class="version-main"><strong>Version ${version.number} · ${version.state}</strong><p>${version.date} · ${version.size}${version.state === "Active" ? " · Used in current answers" : ""}</p></div><span class="status status-${version.state === "Active" ? "active" : version.state === "Failed" ? "failed" : version.state === "Processing" ? "processing" : "ready"}">${version.state}</span></article>`).join("")}</div>
        </section>
      </div>
      <aside>
        <section class="panel">
          <div class="panel-header"><h2>Document details</h2></div>
          <div class="meta-list">
            <div class="meta-row"><span>Pages</span><strong>${doc.pages}</strong></div>
            <div class="meta-row"><span>Searchable chunks</span><strong>${doc.chunks || "—"}</strong></div>
            <div class="meta-row"><span>Extraction</span><strong>${doc.extraction}</strong></div>
            <div class="meta-row"><span>Active version</span><strong>${doc.status === "active" ? `Version ${doc.version}` : "None"}</strong></div>
            <div class="meta-row"><span>Embedding model</span><strong>${doc.status === "active" ? "BGE-M3" : "—"}</strong></div>
          </div>
        </section>
        <section class="panel danger-zone">
          <div class="panel-header"><div><h2>Delete document</h2><p>Immediately removes it from search and chat.</p></div></div>
          <div style="padding:18px 20px"><button class="btn btn-danger btn-sm" data-modal="delete" data-id="${doc.id}">${icons.trash} Delete permanently</button></div>
        </section>
      </aside>
    </div>
  </main>`;
  return appFrame(content, { active: "documents", title: doc.name, parent: "Documents" });
}

function messageTemplate(message) {
  if (message.role === "user") {
    return `<article class="message user"><div class="message-content"><p>${escapeHtml(message.text)}</p></div><span class="message-avatar">AM</span></article>`;
  }
  return `<article class="message assistant"><span class="message-avatar">${icons.sparkles}</span><div class="message-content"><div class="message-meta">ViralLens · Grounded answer</div><p>${escapeHtml(message.text)}</p>${message.citations?.length ? `<div class="citations">${message.citations.map((id) => {
    const citation = state.citations[id];
    return `<button class="citation-chip" data-citation="${id}"><span class="citation-number">${citation.number}</span>${citation.document} · p.${citation.page}</button>`;
  }).join("")}</div>` : ""}${message.note ? `<div class="answer-note">${icons.shield}<span>${message.note}</span></div>` : ""}</div></article>`;
}

function sourcePanel() {
  if (!state.source) return "";
  const source = state.citations[state.source];
  return `<aside class="source-panel" aria-label="Citation source">
    <div class="source-panel-inner">
      <div class="source-head"><h2>Source ${source.number}</h2><button class="btn btn-quiet btn-icon" data-action="close-source" aria-label="Close source">${icons.close}</button></div>
      <div class="source-body">
        <span class="source-label">Document passage</span>
        <div class="source-title"><span class="file-icon">PDF</span><div><strong>${source.document}</strong><span>Active version · Page ${source.page}</span></div></div>
        <span class="source-label">Relevant excerpt</span>
        <blockquote class="source-excerpt">“${source.excerpt}”</blockquote>
        <p class="source-id">${source.id}</p>
        <div class="alert alert-info" style="margin-top:22px">${icons.shield}<span>This citation was validated against passages retrieved for this answer.</span></div>
      </div>
    </div>
  </aside>`;
}

function chatView(id) {
  const conversation = findConversation(id);
  if (!conversation) return notFoundView();
  const doc = findDocument(conversation.documentId);
  const content = `<div class="chat-shell">
    ${sidebar("conversations")}
    ${mobileHeader("Conversation")}
    ${topbar(conversation.title, "Conversations")}
    <main class="chat-main ${state.source ? "source-open" : ""}" id="main-content">
      <section class="chat-column">
        <div class="chat-context">
          <div class="document-pills"><span class="document-pill"><span class="dot"></span>${doc?.name || "Document unavailable"} · v${doc?.version || "—"}</span></div>
          <button class="btn btn-quiet btn-sm" data-action="conversation-menu">${icons.more} Conversation</button>
        </div>
        <div class="chat-messages" id="chat-messages">
          ${conversation.messages.map(messageTemplate).join("")}
          ${state.typing ? `<article class="message assistant"><span class="message-avatar">${icons.sparkles}</span><div><div class="message-meta">Searching the active document</div><span class="typing" aria-label="Generating answer"><span></span><span></span><span></span></span></div></article>` : ""}
        </div>
        <form class="chat-composer-wrap" data-form="question">
          <div class="chat-composer"><textarea name="question" aria-label="Ask a question" placeholder="Ask a question about this document…" rows="1" ${state.typing ? "disabled" : ""}></textarea><button class="btn btn-primary btn-icon" type="submit" aria-label="Send question" ${state.typing ? "disabled" : ""}>${icons.send}</button></div>
          <div class="composer-foot"><span>ViralLens answers from selected documents only.</span><span>Enter to send</span></div>
        </form>
      </section>
      ${sourcePanel()}
    </main>
  </div>`;
  return content;
}

function notFoundView() {
  return `<main class="auth-main" id="main-content" style="min-height:100vh"><div class="empty-state"><div class="empty-icon">${icons.search}</div><h1>Page not found</h1><p>The wireframe route you requested does not exist.</p><button class="btn btn-primary" data-route="/">Return home</button></div></main>`;
}

function modalTemplate() {
  if (!state.modal) return "";
  const { type, id, step = "select" } = state.modal;
  const doc = id ? findDocument(id) : null;

  if (type === "upload" || type === "replace") {
    const replacing = type === "replace";
    const title = replacing ? "Replace document" : "Upload a document";
    const description = replacing
      ? `Add a new version of ${doc?.name}. The current version stays active until processing succeeds.`
      : "Add a PDF, DOCX, or TXT file to your workspace.";
    const file = state.selectedFile;
    return `<div class="modal-backdrop" data-action="backdrop-close">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-modal-panel>
        <div class="modal-head"><div><h2 id="modal-title">${title}</h2><p>${description}</p></div><button class="btn btn-quiet btn-icon" data-action="close-modal" aria-label="Close">${icons.close}</button></div>
        <div class="modal-body">
          ${step === "uploading" ? `<div class="selected-file"><span class="file-icon">${file?.type || "PDF"}</span><div class="selected-file-meta"><strong>${file?.name || "sample-document.pdf"}</strong><span>${file?.size || "2.4 MB"} · Uploading securely</span></div><span>${state.uploading ? "64%" : "100%"}</span></div><div class="upload-progress"><div class="progress"><span style="width:${state.uploading ? "64%" : "100%"}"></span></div><p class="form-help">${state.uploading ? "Checking file type and saving the original…" : "Upload complete. Processing has started."}</p></div>`
          : file ? `<div class="selected-file"><span class="file-icon">${file.type}</span><div class="selected-file-meta"><strong>${file.name}</strong><span>${file.size} · Ready to upload</span></div><button class="btn btn-quiet btn-icon" data-action="clear-file" aria-label="Remove file">${icons.close}</button></div>`
          : `<label class="dropzone" for="file-input"><input id="file-input" type="file" accept=".pdf,.docx,.txt" hidden /><span><span class="drop-icon">${icons.upload}</span><strong>Drop a file here or browse</strong><p>PDF, DOCX, or TXT · Up to 25 MB</p></span></label>`}
          ${step === "select" ? `<div class="alert alert-info" style="margin-top:16px">${icons.shield}<span>Document text is embedded locally and is not sent to an external embedding provider.</span></div>` : ""}
        </div>
        <div class="modal-actions"><button class="btn btn-secondary" data-action="close-modal">${step === "uploading" && !state.uploading ? "Close" : "Cancel"}</button><button class="btn btn-primary" data-action="confirm-upload" data-replace="${replacing}" data-id="${id || ""}" ${!file || step === "uploading" ? "disabled" : ""}>${icons.upload} ${replacing ? "Upload new version" : "Upload document"}</button></div>
      </section>
    </div>`;
  }

  if (type === "delete") {
    return `<div class="modal-backdrop" data-action="backdrop-close">
      <section class="modal modal-sm" role="alertdialog" aria-modal="true" aria-labelledby="modal-title" data-modal-panel>
        <div class="modal-head"><div><h2 id="modal-title">Delete this document?</h2><p>This action cannot be undone.</p></div><button class="btn btn-quiet btn-icon" data-action="close-modal" aria-label="Close">${icons.close}</button></div>
        <div class="modal-body"><div class="alert alert-danger">${icons.trash}<div><strong>${doc?.name}</strong><br />It will immediately stop appearing in retrieval. The original file, chunks, embeddings, and citations will be permanently removed.</div></div><label class="check-row"><input id="confirm-delete" type="checkbox" /><span>I understand this will also invalidate related citation excerpts.</span></label></div>
        <div class="modal-actions"><button class="btn btn-secondary" data-action="close-modal">Keep document</button><button class="btn btn-danger" data-action="confirm-delete" data-id="${id}" disabled>${icons.trash} Delete permanently</button></div>
      </section>
    </div>`;
  }

  if (type === "new-chat") {
    const readyDocs = state.documents.filter((item) => item.status === "active");
    return `<div class="modal-backdrop" data-action="backdrop-close">
      <section class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-modal-panel>
        <div class="modal-head"><div><h2 id="modal-title">Start a conversation</h2><p>Choose the active document to use as evidence.</p></div><button class="btn btn-quiet btn-icon" data-action="close-modal" aria-label="Close">${icons.close}</button></div>
        <div class="modal-body"><div class="field"><label for="chat-document">Document</label><select class="select-like" id="chat-document">${readyDocs.map((item) => `<option value="${item.id}">${item.name} · v${item.version}</option>`).join("")}</select></div><div class="alert alert-info">${icons.shield}<span>Only the selected document’s active, ready version will be searched.</span></div></div>
        <div class="modal-actions"><button class="btn btn-secondary" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="create-chat">${icons.chat} Start conversation</button></div>
      </section>
    </div>`;
  }

  if (type === "conversation") {
    const conversation = findConversation(id);
    return `<div class="modal-backdrop" data-action="backdrop-close">
      <section class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-modal-panel>
        <div class="modal-head"><div><h2 id="modal-title">Conversation options</h2><p>${conversation?.title}</p></div><button class="btn btn-quiet btn-icon" data-action="close-modal" aria-label="Close">${icons.close}</button></div>
        <div class="modal-body">
          <div class="field"><label for="conversation-title">Conversation title</label><input id="conversation-title" value="${escapeHtml(conversation?.title || "")}" /></div>
          <div class="alert alert-danger">${icons.trash}<span>Deleting this conversation removes its messages and saved citation snapshots. Your document is not affected.</span></div>
        </div>
        <div class="modal-actions"><button class="btn btn-danger" data-action="delete-conversation" data-id="${id}">${icons.trash} Delete</button><button class="btn btn-primary" data-action="rename-conversation" data-id="${id}">Save title</button></div>
      </section>
    </div>`;
  }

  return "";
}

function render() {
  const route = currentRoute().split("?")[0];
  let html;
  if (route === "/") html = landingView();
  else if (route === "/sign-in") html = authView("sign-in");
  else if (route === "/sign-up") html = authView("sign-up");
  else if (route === "/dashboard") html = dashboardView();
  else if (route === "/documents") html = documentsView();
  else if (route === "/conversations") html = conversationsView();
  else if (route === "/profile") html = profileView();
  else if (route.startsWith("/documents/")) html = documentDetailView(route.split("/")[2]);
  else if (route.startsWith("/conversations/")) html = chatView(route.split("/")[2]);
  else html = notFoundView();
  app.innerHTML = html;
  portal.innerHTML = modalTemplate();
  requestAnimationFrame(() => {
    const messages = document.querySelector("#chat-messages");
    if (messages) messages.scrollTop = messages.scrollHeight;
  });
}

function showToast(title, message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `${icons.check}<div><strong>${title}</strong><span>${message}</span></div>`;
  toastRegion.append(toast);
  setTimeout(() => toast.remove(), 4200);
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function openModal(type, id) {
  state.selectedFile = null;
  state.uploading = false;
  state.modal = { type, id, step: "select" };
  render();
  requestAnimationFrame(() => document.querySelector("[data-modal-panel] button, [data-modal-panel] input")?.focus());
}

function selectDemoFile(file) {
  if (!file) return;
  const extension = file.name.split(".").pop()?.toUpperCase() || "";
  if (!["PDF", "DOCX", "TXT"].includes(extension)) {
    state.selectedFile = null;
    render();
    showToast("Unsupported file", "Choose a PDF, DOCX, or TXT document.");
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    state.selectedFile = null;
    render();
    showToast("File is too large", "Choose a document smaller than 25 MB.");
    return;
  }
  state.selectedFile = {
    name: file.name,
    size: `${Math.max(0.1, file.size / 1024 / 1024).toFixed(1)} MB`,
    type: extension === "DOCX" ? "DOCX" : extension === "TXT" ? "TXT" : "PDF",
  };
  render();
}

function confirmUpload(replacing, id) {
  state.uploading = true;
  state.modal = { type: replacing ? "replace" : "upload", id, step: "uploading" };
  render();
  setTimeout(() => {
    state.uploading = false;
    if (replacing) {
      const doc = findDocument(id);
      if (doc) {
        const nextVersion = Math.max(...doc.versions.map((version) => version.number)) + 1;
        doc.pendingProgress = 24;
        doc.versions.unshift({
          number: nextVersion,
          state: "Processing",
          date: "Dec 10, 2026",
          size: state.selectedFile?.size || doc.size,
        });
      }
    } else {
      const name = state.selectedFile?.name || "New document.pdf";
      const idBase = name.toLowerCase().replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      state.documents.unshift({
        id: `${idBase}-${Date.now()}`,
        name: name.replace(/\.[^.]+$/, ""),
        type: state.selectedFile?.type || "PDF",
        size: state.selectedFile?.size || "2.4 MB",
        pages: 0,
        status: "processing",
        statusLabel: "Queued",
        progress: 6,
        version: 1,
        updated: "Just now",
        chunks: 0,
        extraction: "Pending",
        versions: [{ number: 1, state: "Processing", date: "Dec 10, 2026", size: state.selectedFile?.size || "2.4 MB" }],
      });
    }
    render();
    showToast(replacing ? "New version uploaded" : "Upload complete", "Processing has started. You can safely close this dialog.");
  }, 850);
}

function retryDocument(id) {
  const doc = findDocument(id);
  if (!doc) return;
  doc.status = "processing";
  doc.statusLabel = "OCR retry";
  doc.progress = 42;
  doc.versions[0].state = "Processing";
  render();
  showToast("Processing restarted", "We’ll keep the current active version unchanged until this succeeds.");
}

function startChat(documentId) {
  const existing = state.conversations.find((conversation) => conversation.documentId === documentId);
  if (existing) routeTo(`/conversations/${existing.id}`);
  else createConversation(documentId);
}

function createConversation(documentId) {
  const doc = findDocument(documentId) || state.documents.find((item) => item.status === "active");
  if (!doc) {
    showToast("No ready documents", "Upload and process a document before starting a chat.");
    return;
  }
  const id = `conversation-${Date.now()}`;
  state.conversations.unshift({
    id,
    title: `New conversation`,
    documentId: doc.id,
    updated: "Just now",
    messages: [
      {
        role: "assistant",
        text: `I’m ready to answer questions using ${doc.name}, version ${doc.version}. I’ll cite the passages I use and tell you when the document does not contain enough evidence.`,
        note: "Only the active document version will be searched.",
      },
    ],
  });
  routeTo(`/conversations/${id}`);
}

function submitQuestion(form) {
  const input = form.elements.question;
  const question = input.value.trim();
  if (!question || state.typing) return;
  const id = currentRoute().split("/")[2];
  const conversation = findConversation(id);
  if (!conversation) return;
  conversation.messages.push({ role: "user", text: question });
  if (conversation.title === "New conversation") {
    conversation.title = question.length > 42 ? `${question.slice(0, 39)}…` : question;
  }
  state.typing = true;
  render();
  setTimeout(() => {
    const unsupported = /weather|stock price|president|outside|not in/i.test(question);
    conversation.messages.push(
      unsupported
        ? {
            role: "assistant",
            text: "I couldn’t find enough information in your uploaded documents to answer that confidently.",
            note: "No citation is shown because the retrieved evidence was insufficient.",
          }
        : {
            role: "assistant",
            text:
              "The active report indicates that enterprise growth and improved subscription retention were the strongest contributors. Enterprise revenue rose 24%, while renewals increased to 93%.",
            citations: ["revenue", "retention"],
            note: "This answer is grounded in 2 passages from the active document version.",
          },
    );
    state.typing = false;
    render();
  }, 1050);
}

document.addEventListener("click", (event) => {
  const routeButton = event.target.closest("[data-route]");
  if (routeButton) {
    event.preventDefault();
    routeTo(routeButton.dataset.route);
    return;
  }

  const scrollButton = event.target.closest("[data-scroll]");
  if (scrollButton) {
    document.querySelector(`#${scrollButton.dataset.scroll}`)?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  const modalButton = event.target.closest("[data-modal]");
  if (modalButton) {
    openModal(modalButton.dataset.modal, modalButton.dataset.id);
    return;
  }

  const filterButton = event.target.closest("[data-filter]");
  if (filterButton) {
    state.filter = filterButton.dataset.filter;
    render();
    return;
  }

  const citationButton = event.target.closest("[data-citation]");
  if (citationButton) {
    state.source = citationButton.dataset.citation;
    render();
    return;
  }

  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const { action, id } = actionButton.dataset;

  if (action === "close-modal") {
    state.modal = null;
    render();
  } else if (action === "backdrop-close" && !event.target.closest("[data-modal-panel]")) {
    state.modal = null;
    render();
  } else if (action === "clear-file") {
    state.selectedFile = null;
    render();
  } else if (action === "confirm-upload") {
    confirmUpload(actionButton.dataset.replace === "true", id);
  } else if (action === "retry") {
    retryDocument(id);
  } else if (action === "chat-doc") {
    startChat(id);
  } else if (action === "new-chat") {
    openModal("new-chat");
  } else if (action === "create-chat") {
    createConversation(document.querySelector("#chat-document")?.value);
  } else if (action === "close-source") {
    state.source = null;
    render();
  } else if (action === "toggle-menu") {
    state.menuOpen = !state.menuOpen;
    document.body.classList.toggle("menu-open", state.menuOpen);
  } else if (action === "logout") {
    state.authenticated = false;
    routeTo("/sign-in");
    showToast("Signed out", "Your session has ended securely.");
  } else if (action === "search") {
    showToast("Search documents", "Global search is represented in the production information architecture.");
  } else if (action === "notifications") {
    showToast("You’re all caught up", "No new processing notifications.");
  } else if (action === "show-help") {
    showToast("Prototype guidance", "Try uploading, retrying OCR, replacing a version, chatting, and opening citations.");
  } else if (action === "conversation-menu") {
    openModal("conversation", currentRoute().split("/")[2]);
  } else if (action === "rename-conversation") {
    const conversation = findConversation(id);
    const title = document.querySelector("#conversation-title")?.value.trim();
    if (conversation && title) conversation.title = title;
    state.modal = null;
    render();
    showToast("Conversation renamed", "The new title is now shown in your history.");
  } else if (action === "delete-conversation") {
    state.conversations = state.conversations.filter((conversation) => conversation.id !== id);
    state.modal = null;
    routeTo("/conversations");
    showToast("Conversation deleted", "Messages and saved citations were removed.");
  } else if (action === "forgot-password") {
    showToast("Reset link requested", "Enter your email and a secure reset link will be sent if the account exists.");
  } else if (action === "change-avatar") {
    showToast("Profile photo", "Photo selection is represented here and will connect to secure upload in production.");
  } else if (action === "change-password") {
    showToast("Password settings", "A secure password-change flow will open here in production.");
  } else if (action === "confirm-delete") {
    const index = state.documents.findIndex((doc) => doc.id === id);
    if (index >= 0) state.documents.splice(index, 1);
    state.conversations = state.conversations.filter((conversation) => conversation.documentId !== id);
    state.modal = null;
    routeTo("/dashboard");
    showToast("Document deleted", "It was immediately removed from search. Secure cleanup is running.");
  }
});

document.addEventListener("change", (event) => {
  if (event.target.matches("#file-input")) {
    selectDemoFile(event.target.files[0]);
  }
  if (event.target.matches("#confirm-delete")) {
    const button = document.querySelector('[data-action="confirm-delete"]');
    if (button) button.disabled = !event.target.checked;
  }
});

document.addEventListener("dragover", (event) => {
  const dropzone = event.target.closest(".dropzone");
  if (!dropzone) return;
  event.preventDefault();
  dropzone.classList.add("dragging");
});

document.addEventListener("dragleave", (event) => {
  event.target.closest(".dropzone")?.classList.remove("dragging");
});

document.addEventListener("drop", (event) => {
  const dropzone = event.target.closest(".dropzone");
  if (!dropzone) return;
  event.preventDefault();
  dropzone.classList.remove("dragging");
  selectDemoFile(event.dataTransfer?.files?.[0]);
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  event.preventDefault();
  if (form.dataset.form === "sign-in" || form.dataset.form === "sign-up") {
    if (!form.checkValidity()) {
      form.querySelectorAll(".field-error").forEach((error) => {
        const input = error.parentElement.querySelector("input");
        error.hidden = input?.checkValidity();
      });
      form.reportValidity();
      return;
    }
    state.authenticated = true;
    routeTo("/dashboard");
    showToast(form.dataset.form === "sign-up" ? "Account created" : "Welcome back", "Your private workspace is ready.");
  } else if (form.dataset.form === "question") {
    submitQuestion(form);
  } else if (form.dataset.form === "profile") {
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    state.profile.name = form.elements.name.value.trim();
    state.profile.email = form.elements.email.value.trim();
    render();
    showToast("Profile updated", "Your personal information has been saved.");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (state.modal) {
      state.modal = null;
      render();
    } else if (state.source) {
      state.source = null;
      render();
    } else if (state.menuOpen) {
      state.menuOpen = false;
      document.body.classList.remove("menu-open");
    }
    return;
  }

  if (event.key === "Enter" && !event.shiftKey && event.target.matches('[name="question"]')) {
    event.preventDefault();
    event.target.closest("form")?.requestSubmit();
  }
});

window.addEventListener("hashchange", render);

if (!location.hash) location.hash = "/";
render();
