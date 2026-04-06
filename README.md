# Selectra

Selectra is a multi-tenant technical interview platform built with Next.js, TypeScript, Prisma, PostgreSQL, TailwindCSS, Zustand, and Monaco Editor.

It supports:

- organization onboarding and reusable interview templates
- JWT auth for admin, interviewer, and candidate roles
- candidate resume intake and structured profile generation
- AI provider switching across OpenAI, Groq, and Gemini
- live interview workflows with coding, theory, API, SQL, and system-design rounds
- interviewer copilot insights and structured report generation

## Stack

- Frontend: Next.js App Router, React, TypeScript, TailwindCSS, shadcn-style components, Zustand, Monaco
- Backend: Next.js route handlers, modular service layer, REST-style APIs
- Database: PostgreSQL + Prisma
- AI: provider abstraction with deterministic fallbacks when provider keys are missing
- Code execution: local JavaScript sandbox plus Judge0-compatible remote execution for Python, Java, and C++

## Requirements

- Node.js 22
- npm 10+
- PostgreSQL 15+ recommended

This repo includes `.nvmrc`, GitHub Actions CI, and verification scripts so local and CI environments stay aligned.

## Project structure

```text
/app
/frontend
/backend
/components
/lib
/ai
/db
/tests
```

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env
```

3. Update `DATABASE_URL` and `JWT_SECRET` in `.env`.

4. Generate Prisma client and run migrations:

```bash
npm run prisma:generate
npm run prisma:migrate -- --name init
```

5. Seed the demo workspace:

```bash
npm run db:seed
```

6. Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo accounts

- `admin@demo-talent.example` / `Password123!`
- `interviewer@demo-talent.example` / `Password123!`
- `candidate@demo-talent.example` / `Password123!`

These are seeded demo identities only. Replace them before using the project in any shared or production-like environment.

## Verification

Run the full pre-push verification suite with:

```bash
npm run verify
```

That runs:

- `npm test`
- `npm run typecheck`
- `npm run build`

CI runs the same verification flow in [`.github/workflows/ci.yml`](/Users/user/Desktop/code/hobby/interviewer/.github/workflows/ci.yml).

## AI provider switching

Provider selection works in two layers:

- environment default via `AI_PROVIDER=openai|groq|gemini`
- tenant override in the admin settings UI

Supported keys:

- `OPENAI_API_KEY`
- `GROQ_API_KEY`
- `GEMINI_API_KEY`

If no provider key is configured, the app falls back to deterministic heuristic generation for:

- resume extraction
- question generation
- interviewer copilot insights
- final report generation

## Code execution

- JavaScript runs locally through a lightweight VM sandbox
- Python, Java, and C++ use Judge0 CE by default via `https://ce.judge0.com`
- You can override that with `JUDGE0_URL`
- Optional `JUDGE0_LANGUAGE_ID_*` environment variables are available if your Judge0 instance uses different language IDs

## Repository hygiene

The repo is configured to avoid committing local or sensitive artifacts:

- `.env*` is ignored except `.env.example`
- `node_modules`, `.next`, `uploads`, logs, cache folders, tsbuildinfo files, and editor files are ignored
- `.editorconfig`, `.gitattributes`, and `.nvmrc` are included for consistent local development

## Production notes

This repo is safe to push as a prototype or starter, but production deployment should still include:

- object storage for resumes instead of local filesystem uploads
- rotated secrets and provider keys
- HTTPS and secure cookie/session policies at the edge
- rate limiting and audit logging on auth and write APIs
- managed Postgres backups and monitoring

## Security

See [SECURITY.md](/Users/user/Desktop/code/hobby/interviewer/SECURITY.md) for repo and deployment guidance.
