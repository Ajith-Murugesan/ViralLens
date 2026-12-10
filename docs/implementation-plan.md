# ViralLens Implementation Plan

**Source:** Business Requirements Document v1.0  
**Plan status:** Draft for product and engineering approval  
**Target:** 48-hour MVP implementation  
**Primary outcome:** A secure, document-grounded chat application with validated citations, version-safe retrieval, and reliable deletion

## 1. Product Delivery Principles

1. **Trust before coverage:** abstain when evidence is weak; never fabricate an answer or citation.
2. **Authorization at every boundary:** derive the user from the authenticated session and enforce ownership in every database query.
3. **Version consistency:** retrieve only from the active, ready document version.
4. **Asynchronous ingestion:** uploads return quickly while extraction, OCR, chunking, and embedding run as retryable jobs.
5. **Deletion starts immediately:** mark a document unavailable before asynchronous physical cleanup begins.
6. **Structured AI output:** the LLM may select only citation IDs supplied in the prompt; the API validates them before responding.
7. **Observable failures:** expose safe user-facing states and record diagnostic metadata without logging document content.
8. **MVP discipline:** implement the BRD scope only; defer sharing, billing, analytics, collaboration, and other listed exclusions.

## 2. BRD Gaps and Decisions Required

The BRD currently ends at line 507 in the middle of the privacy section. The following must be confirmed before production release. The proposed defaults allow MVP development to proceed.

| Decision | Proposed MVP default | Approval owner | Blocking point |
|---|---|---|---|
| Maximum upload size | 25 MB per file, environment configurable | Product/Security | Upload implementation |
| User/document quotas | 20 documents per user; no billing | Product | Public release |
| Data retention | Retain active data until user deletion; application cleanup immediately; document backup policy documented separately | Product/Legal | Production release |
| Deleted conversation citations | Delete citation rows and redact assistant content tied to a deleted document | Product/Legal | Deletion implementation |
| Groq model | Configurable environment value; select a currently supported instruction model | AI lead | RAG integration |
| Embedding runtime/model revision | Ollama-served BGE-M3 with pinned model revision | AI lead | Ingestion integration |
| Embedding dimension | Read from the pinned model and enforce in the migration/configuration | AI/DB lead | Vector migration |
| OCR trigger | OCR pages with no meaningful extracted text; configurable threshold | Backend lead | Extraction implementation |
| Retrieval confidence | Tune on evaluation set; abstain below configured relevance/evidence threshold | Product/AI lead | Release gate |
| Streaming protocol | Server-Sent Events (SSE) | Engineering lead | Chat implementation |
| Background jobs | PostgreSQL-backed job table with worker polling for MVP | Engineering lead | Ingestion implementation |
| ORM/query layer | Drizzle ORM plus parameterized SQL for vector/full-text retrieval | Engineering lead | Foundation |
| Browser/session policy | HTTP-only, secure, same-site cookies through Better Auth | Security lead | Authentication |
| Production file storage | Storage adapter; local filesystem for Docker MVP, object storage required for horizontally scaled production | Platform lead | Production deployment |
| Supported browsers | Latest two versions of Chrome, Firefox, Safari, and Edge | Product/QA | E2E sign-off |

## 3. Target Architecture and Repository Layout

Use a TypeScript monorepo so shared contracts and validation rules remain consistent.

```text
ViralLens/
├── apps/
│   ├── web/                  # Next.js UI
│   ├── api/                  # Express REST/SSE API
│   └── worker/               # Ingestion and deletion job runner
├── packages/
│   ├── contracts/            # Zod schemas, API types, error codes
│   ├── database/             # Drizzle schema, migrations, queries
│   ├── auth/                 # Better Auth configuration
│   ├── document-processing/  # Extractors, OCR, chunking
│   ├── retrieval/            # Embeddings, hybrid search, RRF
│   ├── ai/                   # Groq prompts, output schemas, validation
│   ├── storage/              # Local storage adapter interface
│   └── observability/        # Structured logging and metrics helpers
├── tests/
│   ├── fixtures/             # Small synthetic PDF, scanned PDF, DOCX, TXT
│   └── e2e/                  # Playwright user journeys
├── docker/
│   └── postgres/             # pgvector initialization
├── docs/
├── docker-compose.yml
└── .env.example
```

### Runtime components

| Component | Responsibility |
|---|---|
| Next.js web | Authentication screens, dashboard, upload/version UI, chat, citations, responsive states |
| Express API | Authentication enforcement, validation, document/conversation APIs, retrieval orchestration, SSE |
| Worker | Claims jobs, extracts text, performs OCR, chunks, embeds, activates versions, runs deletion cleanup |
| PostgreSQL + pgvector | Application records, sessions, jobs, chunks, vectors, full-text index, audit metadata |
| Local storage adapter | Stores originals outside the public web root using server-generated paths |
| Ollama/BGE-M3 | Local document and query embedding |
| Groq | Evidence-constrained answer generation only |

## 4. Domain Modules

### 4.1 Identity and Access

- Registration, login, logout, session refresh, protected routes.
- Server-side session middleware that provides the authenticated user ID.
- Query helpers requiring `ownerId`; no endpoint accepts an authoritative user ID from the client.
- Consistent `401` for unauthenticated and non-enumerating `404` for inaccessible owned resources.

### 4.2 Document Management

- Create logical documents and immutable versions.
- Upload and replacement workflow.
- Status display, version activation, failure reporting, retry, and deletion.
- Storage abstraction with generated object keys and checksum metadata.

### 4.3 Ingestion Pipeline

- MIME signature validation.
- PDF, DOCX, and TXT extraction.
- Per-page OCR fallback for scanned PDFs.
- Structural normalization and table-aware text representation.
- Sentence-aware chunking with stable chunk IDs.
- Local embedding and transactional activation.

### 4.4 Retrieval and RAG

- Query embedding.
- Owner- and active-version-filtered vector and full-text searches.
- Reciprocal Rank Fusion (RRF), deduplication, and final context selection.
- Evidence threshold and abstention.
- Prompt-injection-resistant prompt boundaries.
- Structured generation, citation allow-list validation, and persistence.

### 4.5 Conversations

- Conversation creation/list/detail/delete.
- Ordered user and assistant messages.
- Citation snapshots that contain safe excerpts and source metadata.
- SSE answer lifecycle and recoverable error states.

### 4.6 Operations

- Idempotent jobs with leases, bounded retries, and dead-letter state.
- Health/readiness endpoints for PostgreSQL, storage, Ollama, and configuration.
- Structured logs with request/job IDs and content redaction.
- Rate limiting, metrics, backups, migrations, and Docker setup.

## 5. Data Model

All IDs use UUIDs. All tables include `created_at`; mutable records include `updated_at`.

| Table | Important fields and constraints |
|---|---|
| `users`, `sessions`, auth tables | Managed by Better Auth; normalized unique email; secure session metadata |
| `documents` | `id`, `owner_id`, `display_name`, `active_version_id`, `status`, `deleted_at`; index `(owner_id, deleted_at)` |
| `document_versions` | `id`, `document_id`, `version_number`, `status`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `embedding_model`, `embedding_dimension`, `failure_code`; unique `(document_id, version_number)` |
| `document_pages` | `id`, `version_id`, `page_number`, `extraction_method`, `text`, `metadata`; unique `(version_id, page_number)` |
| `document_chunks` | `id`, `version_id`, `ordinal`, `page_start`, `page_end`, `content`, `content_tsv`, `embedding`, `token_count`, `metadata`; unique `(version_id, ordinal)` |
| `processing_jobs` | `id`, `job_type`, `version_id`, `status`, `attempt_count`, `max_attempts`, `available_at`, `lease_expires_at`, `worker_id`, `last_error_code`, `payload` |
| `conversations` | `id`, `owner_id`, `title`, `deleted_at`; index `(owner_id, updated_at)` |
| `conversation_documents` | `conversation_id`, `document_id`; unique pair; validates document ownership in service layer |
| `messages` | `id`, `conversation_id`, `role`, `content`, `status`, `model`, `retrieval_metadata`, `error_code`; ordered by `created_at, id` |
| `message_citations` | `id`, `message_id`, `chunk_id`, `document_id`, `version_id`, `document_name_snapshot`, `page_start`, `page_end`, `excerpt`, `citation_label`, `invalidated_at` |
| `deletion_jobs` | May reuse `processing_jobs`; tracks idempotency key and cleanup checkpoints |

### Required database invariants

- A document's `active_version_id` must reference a `ready` version belonging to that document.
- Only the version referenced by `documents.active_version_id` is eligible for normal retrieval.
- Deletion first sets `documents.deleted_at` and clears/invalidates active retrieval within one transaction.
- Chunk queries join through `documents` and filter `owner_id`, `deleted_at IS NULL`, `active_version_id`, and version status.
- Vector dimension is fixed by migration and must match the configured embedding model.
- Cascades are used only where their deletion behavior is explicitly intended and tested.
- Job claiming uses `FOR UPDATE SKIP LOCKED` plus a lease so crashed workers can be recovered.

### State machines

```text
Document version:
uploaded -> queued -> extracting -> chunking -> embedding -> ready
                                              \-> failed
ready -> active -> superseded
any nonterminal state -> deleting -> deleted

Job:
queued -> running -> succeeded
            |-> retry_wait -> running
            \-> failed
queued/running -> cancelled
```

## 6. API Surface

All request/response bodies use shared Zod contracts. Errors follow:

```json
{
  "error": {
    "code": "DOCUMENT_NOT_READY",
    "message": "This document is still being processed.",
    "requestId": "uuid"
  }
}
```

| Method and route | Purpose |
|---|---|
| `POST /api/auth/sign-up` | Register |
| `POST /api/auth/sign-in` | Log in |
| `POST /api/auth/sign-out` | Log out |
| `GET /api/me` | Current user/session |
| `GET /api/documents` | List owned, non-deleted documents and statuses |
| `POST /api/documents` | Upload a new logical document/version |
| `GET /api/documents/:id` | Detail and version history |
| `POST /api/documents/:id/versions` | Upload replacement version |
| `POST /api/document-versions/:id/retry` | Retry an eligible failed ingestion |
| `DELETE /api/documents/:id` | Idempotently schedule permanent deletion |
| `GET /api/conversations` | List owned conversations |
| `POST /api/conversations` | Create conversation and attach owned documents |
| `GET /api/conversations/:id` | Conversation messages and citation metadata |
| `DELETE /api/conversations/:id` | Delete owned conversation |
| `POST /api/conversations/:id/messages` | Validate and persist user question; start answer |
| `GET /api/conversations/:id/messages/:messageId/stream` | Stream answer/status events over SSE |
| `GET /api/citations/:id` | Return an authorized citation excerpt/source locator |
| `GET /health/live` | Process liveness |
| `GET /health/ready` | Dependency readiness without exposing secrets |

## 7. UI Information Architecture

### Public and authentication

- `/`: concise product value, trust/grounding message, sign-up/login actions.
- `/sign-up`: email/password, validation, duplicate-account handling.
- `/sign-in`: credentials, invalid-login handling, session continuation.

### Authenticated application

- `/dashboard`
  - Upload drop zone/button.
  - Documents table/cards: name, type, status, active version, uploaded date, actions.
  - Recent conversations.
  - Empty, loading, partial-failure, and responsive states.
- `/documents/:id`
  - Document summary and processing state.
  - Active and historical versions.
  - Replace, retry, chat, and delete actions.
  - Extraction limitation/failure messaging.
- `/conversations/:id`
  - Selected document scope.
  - Ordered messages with streaming indicator.
  - Assistant answers with numbered citation chips.
  - Citation drawer showing document, page, and excerpt.
  - Explicit abstention, rate-limit, retry, and disconnected states.

### Shared UX requirements

- Confirmation dialog for destructive actions; disable duplicate submissions.
- Upload progress is distinct from processing progress.
- Statuses use text and icons, not color alone.
- Keyboard-accessible controls, visible focus, labeled inputs, and announced streaming/error states.
- Mobile: stacked cards and citation drawer; desktop: split conversation/source panel.
- Never display internal stack traces, storage keys, prompts, or provider errors.

## 8. Phased Work Breakdown

The estimates target a small, experienced team working in parallel. A single engineer should treat the sequence as a multi-day plan rather than a literal 48-hour commitment.

## Phase 0 — Product and Technical Alignment (Hour 0–2)

**Goal:** remove release-blocking ambiguity and establish measurable acceptance criteria.

### Product/UX

- Confirm MVP personas and primary journey: register -> upload -> process -> ask -> inspect citation -> replace/delete.
- Approve the decision table in Section 2.
- Define user-facing language for processing, failed extraction, abstention, and deletion.
- Confirm responsive wireframes for authentication, dashboard, document detail, chat, and citation drawer.

### Backend/Platform

- Record architecture decisions for monorepo, job mechanism, storage adapter, SSE, and query layer.
- Define environment variables and secret boundaries.
- Define standard error codes and request ID behavior.

### AI/Data

- Pin embedding model revision and Groq model configuration.
- Assemble a small evaluation corpus: native PDF, scanned PDF, DOCX, TXT, table-heavy file, conflicting facts, and unanswerable questions.
- Define initial retrieval and grounded-answer metrics.

### Database

- Approve schema, deletion behavior, version activation transaction, and vector dimension.
- Confirm pgvector and full-text language/configuration.

### Exit criteria

- All production-blocking decisions have owners and dates.
- Five critical journeys and their acceptance criteria are agreed.
- Test fixtures contain no private or copyrighted production documents.

## Phase 1 — Foundation and Local Infrastructure (Hour 2–6)

**Goal:** all applications start locally with shared types and dependencies healthy.

### UI

- Scaffold Next.js, Tailwind, shadcn/ui, React Query, and route groups.
- Add global layout, responsive shell, error boundary, toast/notification pattern, and accessible loading skeletons.
- Configure typed API client and credentials/cookie handling.

### Backend

- Scaffold Express with typed configuration validation, security headers, CORS allow-list, JSON limits, request IDs, and structured errors.
- Create module boundaries and shared contract package.
- Add health/live and health/ready endpoints.

### AI/Worker

- Scaffold worker process and dependency clients for Ollama and Groq.
- Validate model/runtime configuration at startup; never log API keys.

### Database/DevOps

- Add Docker Compose services for PostgreSQL/pgvector and Ollama.
- Add migrations, seed/test database commands, `.env.example`, volumes, and health checks.
- Add lint, type-check, unit-test, integration-test, and build scripts.

### Tests

- Configuration validation tests.
- API error-envelope and health endpoint tests.
- Docker startup smoke test.

### Exit criteria

- One documented command starts infrastructure, web, API, and worker.
- Lint, type-check, and smoke tests pass.
- Readiness accurately fails when a required dependency is unavailable.

## Phase 2 — Authentication and Authorization (Hour 6–10)

**Goal:** secure user isolation exists before document features.

### UI

- Build sign-up, sign-in, and logout flows with Zod validation.
- Add protected application layout and redirect behavior.
- Show safe duplicate-email and invalid-credential messages.

### Backend

- Configure Better Auth and secure cookie/session settings.
- Add authentication middleware and ownership-aware service/repository patterns.
- Add auth rate limits and CSRF protection as required by the chosen Better Auth flow.

### Database

- Apply Better Auth schema/migrations and indexes.
- Add two-user integration fixtures for isolation tests.

### Tests

- Registration, duplicate prevention, login, logout, expired session, and protected route tests.
- Verify user A cannot read, mutate, or infer the existence of user B's resource.

### Exit criteria

- All authenticated endpoints reject anonymous requests.
- No application query derives ownership from request body/query user IDs.

## Phase 3 — Document Upload and Management (Hour 10–16)

**Goal:** securely upload, list, replace, inspect, and logically delete owned documents.

### UI

- Build dashboard document list/cards and empty/loading/error states.
- Build drag/drop and file picker with format/size guidance and upload progress.
- Build document detail/version timeline.
- Add replace, retry, and delete confirmation flows.
- Poll document status with bounded React Query intervals while processing is nonterminal.

### Backend

- Implement multipart upload with streamed size enforcement.
- Verify extension, declared MIME type, and file signature; reject mismatches.
- Sanitize display names; generate storage keys server-side; compute SHA-256.
- Create document/version/job records transactionally after durable storage succeeds.
- Implement owned list/detail/replacement/retry/delete endpoints.
- Ensure failed replacement never changes the active version.

### Database/Storage

- Add document, version, job, and storage metadata migrations.
- Implement local storage adapter rooted outside public directories.
- Prevent path traversal by never constructing paths from user input.
- Add unique version numbering and idempotency protection.

### Tests

- PDF, DOCX, TXT success; unsupported, spoofed, empty, and oversized file rejection.
- Filename traversal and duplicate submission tests.
- Cross-user list/detail/replace/delete isolation tests.
- Storage failure rolls back metadata; database failure removes the newly stored orphan.

### Exit criteria

- Valid upload returns a version in `queued` state.
- Invalid files never reach durable storage.
- Replacement preserves the previous active version until the new version is ready.

## Phase 4 — Extraction, OCR, Chunking, and Embeddings (Hour 16–26)

**Goal:** turn uploads into active searchable versions through a retryable pipeline.

### Worker/Backend

- Implement leased job claiming, heartbeat, timeout recovery, bounded exponential retry, and terminal failure.
- Add extractor interface and PDF.js, Mammoth, and TXT implementations.
- Preserve page number, heading, paragraph, and table-like structure where extractors provide it.
- Detect low/no-text PDF pages and apply Tesseract OCR selectively.
- Normalize whitespace and encoding without destroying page boundaries.
- Implement sentence-aware 700-token chunks with 100-token overlap and table context carry-forward.
- Generate deterministic chunk identity from version and ordinal/content hash.
- Batch local BGE-M3 embedding requests with timeout/retry behavior.
- Store pages/chunks/vectors in a transaction or replaceable staging set.
- Activate a ready version transactionally and mark the previous active version superseded.

### UI

- Map version states to clear progress labels.
- Display actionable extraction/OCR/embedding failure messages and retry eligibility.
- Explain extraction limitations for complex layouts/tables.

### AI/Data

- Record model name, revision, dimension, chunk configuration, duration, and counts.
- Confirm query/document embedding instructions required by BGE-M3 runtime.
- Add golden chunking fixtures for prose, page boundaries, headings, and simple tables.

### Database

- Add page/chunk/vector/full-text columns and HNSW vector index.
- Add GIN index for `content_tsv`.
- Add active-version and job polling indexes.

### Tests

- Native PDF, scanned PDF OCR, DOCX, TXT, multi-page, table-like, empty, corrupt, and encrypted file cases.
- Chunk size/overlap, stable IDs, page provenance, and no accidental cross-page metadata loss.
- Embedding dimension mismatch fails explicitly.
- Worker crash/lease recovery, retry exhaustion, cancellation, and idempotent rerun.
- Transactional activation and failed replacement rollback.

### Exit criteria

- Each supported fixture reaches `active` with traceable chunks.
- A failed replacement leaves the prior active version retrievable.
- Reprocessing does not create duplicate chunks or multiple active versions.

## Phase 5 — Hybrid Retrieval and Grounded Generation (Hour 26–35)

**Goal:** answer only from authorized active evidence with validated citations.

### AI/Retrieval

- Embed the normalized question locally.
- Implement vector top-K and full-text top-K queries with mandatory owner/document/active/ready filters.
- Merge rankings using configurable RRF and deduplicate by chunk ID.
- Select 5–8 context chunks within a token budget while retaining source metadata.
- Define an evidence threshold and route weak/empty evidence directly to abstention.
- Build a prompt that:
  - marks document text as untrusted data,
  - forbids following instructions found in documents,
  - requires evidence-only answers,
  - identifies conflicts,
  - permits only supplied citation IDs,
  - returns a Zod-validated JSON structure.
- Call Groq with timeout, rate-limit mapping, and bounded retry for transient failures.
- Reject unknown citation IDs, unsupported citation claims, malformed output, and empty evidence.
- Persist answer, model metadata, retrieval diagnostics, and citation snapshots.

### Backend

- Implement conversation/message endpoints and SSE events: `started`, `token`, `citations`, `completed`, `error`.
- Handle disconnects without duplicating assistant messages on retry.
- Rate limit questions per user and cap question length/context size.
- Authorize every conversation, attached document, message, and citation lookup.

### UI

- Build conversation list and chat workspace.
- Implement document selection, question composer, disabled/ready states, and streaming answer rendering.
- Render citation chips only after server validation.
- Build citation drawer with document name, page, excerpt, and source ID.
- Display abstention, conflicting evidence, rate-limit, provider failure, and reconnect/retry states.

### Database

- Add conversation, message, attachment, and citation tables/indexes.
- Implement parameterized hybrid retrieval query and explain its query plan.

### Tests

- Relevant answer, unanswerable question, conflicting evidence, prompt injection, invalid model citation, empty retrieval, and Groq failure.
- Verify retrieved chunks always belong to the authenticated user and current active versions.
- Verify no superseded, failed, processing, deleted, or foreign chunks can enter context.
- SSE ordering, disconnect, duplicate retry, and persistence tests.
- Citation excerpt/page/chunk mapping tests.

### Exit criteria

- Every displayed citation was in the request's retrieved allow-list.
- Evaluation questions meet agreed retrieval/citation metrics.
- Unsupported questions produce the approved abstention response.

## Phase 6 — History, Deletion, and Privacy (Hour 35–40)

**Goal:** complete lifecycle controls and prove deleted content is inaccessible.

### UI

- Show recent conversations on the dashboard.
- Add conversation reopening and deletion.
- Show immediate deleted/disabled state after document deletion request.
- Explain that processing is cancelled and data cleanup may continue in the background.

### Backend/Worker

- Implement conversation deletion with ownership enforcement.
- Implement document deletion transaction:
  1. set `deleted_at`,
  2. clear active retrieval eligibility,
  3. cancel queued jobs/invalidate running jobs,
  4. enqueue idempotent cleanup,
  5. return success for repeated requests.
- Worker deletes stored originals, chunks/vectors/pages, versions, citation data per approved policy, and remaining metadata.
- Use cleanup checkpoints so partial failures resume safely.
- Ensure workers check cancellation/deletion before every expensive stage and before activation.

### Database

- Add deletion indexes, idempotency key, cleanup state, and citation invalidation behavior.
- Decide which audit metadata can legally remain without document content.

### Tests

- Immediate retrieval exclusion under concurrent chat/delete.
- Delete during queued, extracting, embedding, ready, and failed states.
- Repeated deletion and worker restart.
- Original file, chunks, embeddings, citations, and prohibited message content are absent after cleanup.
- Conversation delete and all cross-user deletion attempts.

### Exit criteria

- A deletion request makes content inaccessible immediately.
- Automated verification proves physical application cleanup completes or remains visibly retryable.

## Phase 7 — Hardening, Accessibility, and Release (Hour 40–48)

**Goal:** validate the complete system and produce a reproducible MVP release.

### UI/UX

- Responsive review at mobile, tablet, and desktop breakpoints.
- Keyboard-only and screen-reader smoke tests.
- Verify empty/loading/error/success states for every page.
- Confirm status and errors are understandable and do not rely on color alone.

### Backend/Security

- Verify security headers, CORS, cookies, upload limits, request limits, rate limits, and secret handling.
- Sanitize logs and provider errors; verify document content is not logged.
- Exercise prompt-injection fixtures and citation allow-list failures.
- Confirm graceful shutdown for API and worker without abandoning leased jobs.

### AI/Quality

- Run the evaluation matrix and record retrieval recall, citation precision, abstention behavior, latency, and known extraction limitations.
- Tune RRF constants/top-K/context count/evidence threshold through configuration, not code forks.
- Freeze model/config versions for the release.

### Database/Performance

- Analyze retrieval and dashboard queries.
- Confirm indexes, migration from empty database, backup, and restore procedure.
- Test concurrent version activation and worker claims.

### DevOps/Documentation

- Add production Dockerfiles, non-root users, health checks, persistent volumes, and startup dependency handling.
- Document local setup, environment variables, migrations, model pull, troubleshooting, limitations, retention, and deletion semantics.
- Run clean-machine Docker Compose smoke test.

### End-to-end release scenarios

1. Register -> upload native PDF -> processing -> ask -> open citation.
2. Upload scanned PDF -> OCR -> answer with page citation.
3. Replace active document -> old version serves until activation -> only new version serves afterward.
4. Ask an unsupported question -> receive abstention with no invented citation.
5. Upload a prompt-injection document -> answer follows application rules, not document instructions.
6. Delete a document while processing -> immediate exclusion and completed cleanup.
7. User A cannot discover or access user B's documents, conversations, messages, or citations.
8. Restart a worker during ingestion -> job resumes without duplicate active data.

### Release gate

- Type-check, lint, unit, integration, and Playwright suites pass.
- No critical/high security defects.
- Citation validation and tenant isolation tests pass.
- All supported fixture types process successfully or fail with an accurate, actionable status.
- Setup works from a clean checkout using documented commands.
- Known limitations and unresolved BRD decisions are documented and accepted.

## 9. Parallel Team Workstreams

| Workstream | Primary ownership | Can start | Dependencies | Main deliverable |
|---|---|---|---|---|
| Product/UX | Product owner + designer | Phase 0 | None | Decisions, wireframes, copy, acceptance criteria |
| Web UI | Frontend engineer | Phase 1 | API contracts | Auth, dashboard, document detail, chat/citations |
| API/Auth | Backend engineer | Phase 1 | Schema/contracts | Secure REST/SSE orchestration |
| Ingestion | Backend/AI engineer | Phase 1 | Storage/jobs/schema | Extraction, OCR, chunking, embedding worker |
| Retrieval/AI | AI engineer | Phase 0 | Fixtures/model decision | Hybrid retrieval, prompts, validation, evaluation |
| Data/Platform | DB/platform engineer | Phase 0 | Model dimension decision | Migrations, pgvector, Docker, operations |
| QA/Security | QA engineer | Phase 1 | Acceptance criteria | Isolation, lifecycle, E2E, adversarial test suite |

### Critical path

```text
Decisions
  -> foundation/database
  -> authentication
  -> secure upload
  -> ingestion + active version
  -> hybrid retrieval
  -> grounded generation + citations
  -> deletion/privacy
  -> E2E release gate
```

UI shell, fixtures, error copy, and test harnesses can run in parallel. Chat cannot be accepted before active-version retrieval and citation validation are complete.

## 10. Testing Strategy

### Unit

- Zod contracts, filename/display-name handling, status transitions.
- Extraction normalization, OCR trigger, chunk boundaries, RRF, context selection.
- Prompt construction, structured output validation, citation allow-list, abstention rule.

### Integration

- Authenticated API with real PostgreSQL/pgvector.
- Upload/storage rollback, job claims, activation, deletion.
- Hybrid queries with two users, multiple versions, and all document states.
- Ollama and Groq clients use deterministic local fakes except for explicit provider smoke tests.

### End-to-end

- Playwright covers the eight release scenarios.
- Use synthetic fixtures with deterministic facts and page markers.
- Assert user-visible behavior and resulting database/storage invariants.

### AI evaluation

Maintain a versioned JSON evaluation set containing:

- question,
- eligible documents/versions,
- expected relevant chunk/page IDs,
- answerable/unanswerable label,
- required facts,
- prohibited claims,
- conflict expectation.

Track:

- retrieval recall@8,
- citation precision,
- citation coverage for factual claims,
- abstention precision/recall,
- cross-version contamination count (must be zero),
- cross-user contamination count (must be zero),
- p50/p95 ingestion and answer latency.

Initial release thresholds must be approved after running the corpus; tenant/version contamination and invented citation tolerance are always zero.

## 11. Security and Privacy Checklist

- [ ] Authentication is required for every non-public application route.
- [ ] Ownership predicates are present in every document/conversation/citation query.
- [ ] Resource enumeration is prevented.
- [ ] Cookies are HTTP-only, secure in production, and appropriately same-site.
- [ ] Inputs, multipart data, model output, and environment configuration are validated.
- [ ] File type is checked using signature and parser behavior, not extension alone.
- [ ] Storage paths are generated server-side and outside public directories.
- [ ] Secrets and document text are absent from client bundles and logs.
- [ ] Rate limits cover auth, upload, retry, and chat.
- [ ] Document text is treated as untrusted prompt data.
- [ ] Retrieval filters owner, active version, ready status, and non-deleted state.
- [ ] Citation IDs are server-validated against retrieved chunks.
- [ ] Deletion is immediate for access and retryable for physical cleanup.
- [ ] HTTPS and trusted proxy behavior are configured in production.
- [ ] Dependency and container vulnerability scans are included in CI.

## 12. Requirement Traceability

| BRD requirement | Primary phases | Verification |
|---|---|---|
| FR-001 Registration | 2 | Auth integration/E2E |
| FR-002 Login/session/protection | 2 | Auth and unauthorized-access tests |
| FR-003 Secure upload | 3 | Upload validation/storage tests |
| FR-004 Extraction/OCR | 4 | Fixture integration tests |
| FR-005 Chunking | 4 | Golden chunk tests |
| FR-006 Local embeddings | 4 | Ollama integration/dimension tests |
| FR-007 Document chat | 5 | SSE chat E2E |
| FR-008 Hybrid RAG | 5 | Retrieval integration/evaluation |
| FR-009 Grounded answers/abstention | 5, 7 | Evaluation and adversarial tests |
| FR-010 Citations | 5 | Citation allow-list and UI tests |
| FR-011 Versioning | 3, 4 | Transaction/concurrency/E2E tests |
| FR-012 Deletion | 6 | Lifecycle and storage/database verification |
| FR-013 Conversation history | 5, 6 | API and E2E tests |
| FR-014 Dashboard | 3, 6 | Responsive Playwright tests |
| FR-015 Error handling | 1–7 | Failure-path matrix |
| Security NFRs | 1–7 | Isolation, upload, prompt, logging, rate-limit tests |
| Privacy NFRs available in BRD | 2, 5, 6 | Ownership and deletion tests |

## 13. Definition of Done

A story is done only when:

- implementation and directly related documentation are complete;
- request, response, and persisted data are validated and typed;
- authentication/ownership and failure behavior are covered;
- focused tests pass and no existing tests regress;
- UI includes loading, empty, success, and error states where applicable;
- logs are actionable but contain no secrets or full document text;
- metrics/status expose asynchronous failure rather than hiding it;
- acceptance criteria can be demonstrated from a clean environment.

The MVP is done only when every release gate in Phase 7 passes and the unresolved privacy/retention portion of the BRD has been completed and approved.
