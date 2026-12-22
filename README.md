# Dellivery NDR Rescue

AI-powered multilingual delivery recovery platform for Dellivery's last-mile D2C operations.

## Architecture & Modules

- **Operations Dashboard (`/dashboard`)**: Live KPIs (Total NDRs, Pending Conversations, Contacted, Rescued, RTO Confirmed, Rescue %, Re-attempt Actioned %, Median Resolution Time, Est. RTO Savings, Cost/Rescued Shipment), Recharts visualizations, NDR ingestion pipeline health, and explicit demo fallback toggle.
- **Shipment Management (`/shipments`, `/shipments/[awb]`)**: Searchable, filterable, paginated shipment table with masked PII, recovery action audit, and complete `ShipmentTimeline`.
- **AI Conversation Engine (`src/lib/agent/`)**: Deterministic state machine + Gemini structured JSON intent/entity extraction (`en`, `hi`, `hinglish`, `ta`), Zod validation, PII masking before any LLM prompt, STOP opt-out, abuse closure, no-refund/discount guardrails, and business-rule validation (today..+3 days IST, no Sundays, pincode serviceability).
- **Customer Chat & Human Takeover (`/conversations`, `/chat/[conversationId]`)**: WhatsApp-style chat interface, human takeover/pause/resume controls, manual operator replies, and built-in customer simulator.
- **Brand Configuration & Health (`/settings`)**: Database-backed `BrandConfig` management and `/api/health` monitoring.
- **TMS Client (`src/lib/tms/`)**: Shared 30 req/min/key rate limiter (Supabase RPC with in-memory fallback), exponential backoff + jitter on 5xx, `Retry-After` on 429, and deterministic `Idempotency-Key` headers on all writes.
- **Automated Evaluation (`POST /api/eval/conversations`, `POST /api/eval/conversations/[id]/messages`)**: Gated by `ENABLE_EVAL_ROUTES=true`.

## Setup

```bash
npm install
cp .env.example .env.local
```

Configure `.env.local` with:
- `TMS_BASE_URL` & `TMS_API_KEY` (obtain via `POST https://d2fx6o52qv8n2b.cloudfront.net/v1/sandbox/tenants`)
- `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `INTERNAL_API_SECRET` & `PII_ENCRYPTION_KEY` (`openssl rand -base64 32`)
- `GEMINI_API_KEY`
- `ENABLE_EVAL_ROUTES=true` (when running automated evaluation)

Apply `supabase/migrations/001_tms_rate_limit.sql` in the Supabase SQL Editor, then push the Prisma schema:

```bash
npx prisma generate
npx prisma db push
npm run dev
```

## Verification & Evaluation

```bash
npm run typecheck
npm test
npm run build
npx tsx scripts/evaluate-conversations.ts
```

## Vercel + Supabase Deployment

1. Push the repository to GitHub/GitLab and import into Vercel.
2. Add all production environment variables from `.env.example` in Vercel Project Settings (never commit `.env*` files).
3. Run `npx prisma db push` against your production Supabase database and apply `supabase/migrations/001_tms_rate_limit.sql`.
4. Trigger `POST /api/ndr/sync` on a scheduled cron (e.g. Vercel Cron every 5 minutes) with `Authorization: Bearer $INTERNAL_API_SECRET`.
