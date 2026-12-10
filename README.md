# ViralLens

ViralLens is a document intelligence application that provides
evidence-grounded answers with validated source citations.

## Current implementation

The repository is an npm workspace containing:

- `apps/web`: Next.js and Tailwind web application.
- `apps/api`: Express API with validated configuration, security middleware,
  request IDs, and typed health/error responses.
- `apps/worker`: background worker process foundation.
- `packages/contracts`: shared Zod API contracts.
- `docs/wireframes`: interactive static product wireframe.

## Requirements

- Node.js 22.18 or newer
- npm 11 or newer

## Local development

```bash
npm install
npm run db:up
npm run db:setup
npm run dev
```

Before starting the API, copy `.env.example` to `.env` and set
`BETTER_AUTH_SECRET` to a high-entropy value of at least 32 characters. Generate
one with:

```bash
openssl rand -base64 32
```

Default local endpoints:

- Web: `http://localhost:3000`
- API liveness: `http://127.0.0.1:4000/health/live`

PostgreSQL runs through Docker Compose on port `5432`. Stop the local database
with `npm run db:down`.

If PostgreSQL is already installed and running locally, Docker is optional.
Skip `npm run db:up` and run `npm run db:setup` to create the configured
database and apply the authentication schema.

## Validation

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

See `docs/implementation-plan.md` for the phased delivery plan and
`docs/brd.md` for the source business requirements.