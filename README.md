# ReRoute AI — Dellivery NDR Rescue

AI-powered multilingual delivery recovery platform for Dellivery's last-mile D2C operations.

## Architecture & Modules

- **Public Landing Page (`/`)**: Futuristic dark AI command-center landing page with interactive workflow timeline, product showcase tabs, multilingual sample conversation preview, analytics preview, and persistent **Request a Demo** modal (`POST /api/demo-requests`).
- **Authentication & RBAC (`/login`, `/forgot-password`, `/reset-password`)**: Supabase Auth with HttpOnly, Secure (in production), SameSite=Lax session cookies, server-side verification, and database-backed roles (`ADMIN`, `OPERATIONS_MANAGER`, `OPERATOR`).
- **Operations Dashboard (`/dashboard`)**: Live KPIs, Recharts visualizations, filters (date, brand, city, reason, status, language, source), NDR ingestion health, TMS sync button, and isolated demo data controls.
- **Shipment Management (`/shipments`, `/shipments/[awb]`)**: Searchable, filterable, paginated shipment table with masked PII, recovery action audit, and complete `ShipmentTimeline`.
- **AI Conversation Engine (`src/lib/agent/`)**: Deterministic state machine + Gemini structured JSON intent/entity extraction (`en`, `hi`, `hinglish`, `ta`), Zod validation, PII masking before any LLM prompt, `STOP` opt-out, abuse closure, no-refund/discount guardrails, and IST delivery window/pincode validation.
- **Customer Chat & Human Takeover (`/conversations`, `/human-takeover`, `/chat/[conversationId]`)**: 3-panel WhatsApp-style inbox with 3s polling, operator claim/assign/resolve/close, internal notes, manual replies, and customer simulator.
- **QA & Simulation Suite (`/testing`, `/dashboard/testing`)**: 200-conversation evaluation runner, failure inspection, CSV/JSON exports, and k6 load test suite (`tests/load/`).
- **Brand Configuration & Integration Health (`/settings`)**: Database-backed `BrandConfig`, Meta WhatsApp Business Cloud API onboarding, and live integration diagnostics (`ADMIN` only).
- **TMS Client (`src/lib/tms/`)**: Shared 30 req/min/key rate limiter (Supabase RPC with in-memory fallback), exponential backoff + jitter on 5xx, `Retry-After` on 429, and deterministic `Idempotency-Key` headers on all writes.
- **Automated Evaluation (`POST /api/eval/conversations`, `POST /api/eval/conversations/[id]/messages`)**: Gated by `ENABLE_EVAL_ROUTES=true`.

See [architecture.md](architecture.md) for full system diagrams and [docs/production-readiness.md](docs/production-readiness.md) for the security & launch checklist.

## Demo Login & Strict Data Isolation

ReRoute AI supports a controlled **Demo Login** button on `/login` for client presentations — with **no hardcoded admin passwords** and **strict server-side isolation** from real production records.

### How to enable Demo Login

1. Create a dedicated non-admin demo user in **Supabase Dashboard → Authentication → Users** (never reuse an admin account).
2. Add these variables to `.env.local` (and Vercel Environment Variables):

```env
SUPABASE_ANON_KEY=<your-supabase-anon-or-publishable-key>
ENABLE_DEMO_LOGIN=true
DEMO_ACCOUNT_EMAIL=<your-demo-user-email>
DEMO_ACCOUNT_PASSWORD=<your-demo-user-password>
```

3. Seed realistic fake demo data (`isDemo: true`, AWBs prefixed `DLVDEMO*`):

```bash
npm run db:seed:demo -- --count=200
```

4. Visit `/login` and click **Continue with Controlled Demo Account**.

### What Demo Users Can & Cannot Access

| Allowed (Demo / Fake Data Only) | Blocked Server-Side (`403` / `404` / Hidden) |
| --- | --- |
| View demo shipments (`isDemo: true`), KPIs, charts, brand/city filters, and demo conversations | Real TMS shipments (`isDemo: false`) — filtered out of every query & returns `404` on direct AWB/ID lookup |
| Search demo shipments (e.g. `/shipments?q=pune`) and open demo chat threads | Real shipment counts (`realShipments` forced to `0`) and real `IngestionRun` logs |
| Test customer replies, Hinglish/Hindi/Tamil parsing, and takeover on `DLVDEMO*` records locally | `/settings`, `BrandConfig`, `IntegrationConfig`, and `/api/integrations/health` (`403`) |
| Run mock simulations (`mode: "mock"`, `persist: false`) | Triggering real TMS sync (`/api/tms/sync`), modifying/clearing global datasets (`/api/demo`), live WhatsApp sends (`/api/whatsapp/send`), or persisted/staging simulations (`403`) |

> Note: Demo account login forces `isDemo: true` and `role: OPERATIONS_MANAGER` on every sign-in so a demo account can never escalate to `ADMIN`.

## Setup

```bash
npm install
cp .env.example .env.local
```

Configure `.env.local` with:
- `TMS_BASE_URL` & `TMS_API_KEY` (obtain via `POST https://d2fx6o52qv8n2b.cloudfront.net/v1/sandbox/tenants`)
- `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `INTERNAL_API_SECRET` & `PII_ENCRYPTION_KEY` (`openssl rand -base64 32`)
- `GEMINI_API_KEY`
- Optional: `WHATSAPP_*` (Meta Cloud API), `ENABLE_DEMO_LOGIN=true` + `DEMO_ACCOUNT_*`, `ENABLE_EVAL_ROUTES=true`

Apply `supabase/migrations/001_tms_rate_limit.sql` in the Supabase SQL Editor, then push the Prisma schema and start:

```bash
npx prisma generate
npx prisma db push
npm run dev
```

Promote an authenticated user to `ADMIN` in Supabase SQL Editor:

```sql
UPDATE "UserProfile" SET role = 'ADMIN' WHERE email = 'your-admin@company.com';
```

## Verification & Evaluation

```bash
npm run typecheck
npm test
npm run build
npm run test:simulation:200
npx tsx scripts/evaluate-conversations.ts
```

## Vercel + Supabase Deployment

1. Push the repository to GitHub/GitLab and import into Vercel.
2. Add all production environment variables from `.env.example` in Vercel Project Settings (never commit `.env*` files).
3. Run `npx prisma db push` against your production Supabase database and apply `supabase/migrations/001_tms_rate_limit.sql`.
4. Trigger `POST /api/ndr/sync` on a scheduled cron with `Authorization: Bearer $INTERNAL_API_SECRET`.
