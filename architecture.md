# ReRoute AI (Dellivery NDR Rescue) — System Architecture

> **Version:** 1.1 · **Last Updated:** 2026-12-24  
> **Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Prisma 6.19.3 · Supabase PostgreSQL · Google Gemini 2.5 Flash · Meta WhatsApp Business Cloud API · Vercel

---

## 1. Executive Summary

**ReRoute AI (Dellivery NDR Rescue)** is an enterprise-grade, multilingual Non-Delivery Report (NDR) recovery platform built for Dellivery's D2C last-mile operations. Roughly 18% of COD shipments fail on the first delivery attempt, and each Return-to-Origin (RTO) costs ₹150–₹200 in two-way freight.

The platform automates customer outreach in **English, Hindi, Hinglish, and Tamil** using a **deterministic recovery state machine paired with structured Gemini LLM intent extraction**, validates business rules (delivery window, non-Sunday constraint, pincode serviceability), writes outcomes back idempotently to Dellivery's TMS, and gives the Gurugram NDR desk real-time visibility and human takeover control.

---

## 2. High-Level System Architecture

```mermaid
flowchart TB
    subgraph External["External Systems"]
        TMS["Dellivery TMS Sandbox\n(30 req/min/key, flaky 5xx)"]
        META["Meta WhatsApp Cloud API\n(Graph v21.0 + Webhooks)"]
        GEMINI["Google Gemini API\n(gemini-2.5-flash JSON mode)"]
        OPS["Ops Team & Brand Leads\n(Desktop / Mobile Browser)"]
        EVAL["Automated Evaluation Harness\n(POST /api/eval/*)"]
    end

    subgraph Edge["Vercel Edge & Middleware"]
        MW["src/middleware.ts\nHTTPS · Security Headers · CORS\nCSRF Origin Check · Rate Limit"]
    end

    subgraph App["Next.js 15 App Router (Node.js Runtime)"]
        UI["Operations Console UI\n/dashboard · /shipments · /conversations\n/chat/[id] · /dashboard/testing · /settings\n/privacy · /terms"]
        API["REST API Route Handlers\n/api/dashboard · /api/shipments · /api/conversations\n/api/tms/sync · /api/ndr/sync · /api/demo\n/api/whatsapp/webhook · /api/whatsapp/send\n/api/integrations/health · /api/eval/*"]
    end

    subgraph Core["Domain & Service Layer"]
        ING["Ingestion Service\nsrc/services/ingestion.service.ts"]
        ORCH["Conversation Orchestrator\nsrc/lib/agent/orchestrator.ts\n(Deterministic State Machine + Safety)"]
        REC["Recovery Service\nsrc/services/recovery.service.ts\n(Idempotent Write-backs)"]
        WA["WhatsApp Service\nsrc/services/whatsapp.service.ts\n(Signature + Dedupe + Sandbox Guard)"]
        DEMO["Demo Service\nsrc/services/demo.service.ts\n(Isolated isDemo=true Generator)"]
        SEC["Security & PII Layer\nsrc/lib/pii.ts (AES-256-GCM)\nsrc/lib/security.ts"]
        TMSC["Resilient TMS Client\nsrc/lib/tms/client.ts\n(Backoff · Jitter · Retry-After)"]
    end

    subgraph Data["Data & State Layer (Supabase PostgreSQL)"]
        DB[("PostgreSQL via Prisma 6.19.3\n15 Normalized Models\nTransaction Pooler :6543\nSession Pooler :5432 (CLI)")]
        RL[("Shared Rate Limit RPC\npublic.consume_tms_rate_limit")]
    end

    OPS --> MW --> UI --> API
    EVAL --> MW --> API
    META -->|"Signed Webhook POST\n(x-hub-signature-256)"| MW
    API --> ING & ORCH & REC & WA & DEMO
    ORCH --> SEC
    ORCH -->|"PII-Masked Prompt\nStrict Zod JSON"| GEMINI
    ORCH --> REC
    REC --> TMSC -->|"Bearer + Idempotency-Key"| TMS
    TMSC --> RL
    ING --> TMSC
    WA --> META
    ING & ORCH & REC & WA & DEMO --> DB
```

---

## 3. Core Architectural Principles

1. **Deterministic Control Over LLM Actions**: The LLM (`gemini-2.5-flash`) is strictly limited to structured JSON intent/entity extraction validated by Zod (`src/lib/agent/types.ts`). It **cannot** invoke arbitrary TMS endpoints. All state transitions, date/slot validations, pincode checks, and TMS write-backs are executed deterministically by `src/lib/agent/orchestrator.ts` and `src/services/recovery.service.ts`.
2. **Idempotent External Writes**: Every logical write operation computes a deterministic `Idempotency-Key` (e.g., `reattempt:<awb>:<date>:<slot>` or SHA-256 of canonical address payload) and persists a `RecoveryAction` row *before* calling the TMS. If a write response is lost or times out, retries reuse the exact same key to prevent duplicate courier bookings.
3. **Shared Rate Limiting Across Serverless Instances**: Vercel scales API handlers horizontally, so in-memory rate limits alone cannot protect a global 30 req/min/key TMS quota. `src/lib/tms/rate-limiter.ts` uses a PostgreSQL atomic window function (`consume_tms_rate_limit` in `supabase/migrations/001_tms_rate_limit.sql`) with an in-memory fallback when Supabase RPC credentials are absent in local unit tests.
4. **Defense-in-Depth Privacy & PII Isolation**:
   - Customer names, phone numbers, street addresses, landmarks, and pincodes are encrypted at rest with **AES-256-GCM** (`src/lib/pii.ts`).
   - Only masked representations (`customerNameMasked`, `phoneMasked`, `pincodeMasked`) are exposed in UI tables.
   - `maskPii()` strips phone numbers and 6-digit pincodes before any text reaches Gemini prompts, message tables, or audit logs.
   - `phoneHash` uses HMAC-SHA256 for deterministic lookup without exposing raw numbers.
5. **Strict Demo vs. Production Isolation**: Demo records carry `isDemo = true` (`AWB` prefix `DLVDEMO*`). Demo resets (`clearDemoData()`) delete only `isDemo = true` rows, demo conversations never call the live TMS sandbox, and demo shipments are blocked from real WhatsApp sends unless an explicit `sandboxTestPhone` is configured.

---

## 4. End-to-End Workflows

### 4.1 NDR Ingestion & Recovery Write-Back

```mermaid
sequenceDiagram
    autonumber
    participant Cron as Vercel Cron / Ops UI
    participant Sync as /api/ndr/sync or /api/tms/sync
    participant Ing as IngestionService
    participant TMS as Dellivery TMS
    participant DB as Supabase PostgreSQL

    Cron->>Sync: POST (Bearer INTERNAL_API_SECRET for cron)
    Sync->>Ing: runNdrIngestion({ startPage, maxPages })
    Ing->>DB: Create IngestionRun (status: "running")
    loop Paginated Fetch (max 30 req/min)
        Ing->>TMS: GET /v1/ndr?status=open&page=N&per_page=50
        TMS-->>Ing: NdrPage (429 Retry-After / 5xx exponential backoff)
        Ing->>Ing: Redact raw PII & encrypt sensitive fields
        Ing->>DB: Upsert Shipment & NdrEvent (by unique ndrId)
        alt New NDR event
            Ing->>DB: Append ShipmentTimeline (ndr_received)
        end
    end
    Ing->>DB: Update IngestionRun (succeeded, counts, nextPage)
    Sync-->>Cron: Summary JSON
```

### 4.2 Multilingual WhatsApp Customer Recovery

```mermaid
sequenceDiagram
    autonumber
    participant Cust as Customer (WhatsApp)
    participant WH as /api/whatsapp/webhook
    participant WASvc as WhatsAppService
    participant Orch as Orchestrator
    participant LLM as Gemini 2.5 Flash
    participant Rec as RecoveryService
    participant TMS as Dellivery TMS
    participant DB as Supabase PostgreSQL

    Cust->>WH: Message ("Kal subah bhej do")
    WH->>WH: Verify HMAC x-hub-signature-256
    WH->>WASvc: processMetaWebhookEvents(payload)
    WASvc->>DB: Insert WhatsAppWebhookEvent (dedupeKey unique)
    WASvc->>Orch: processCustomerMessage(conversationId, text)
    Orch->>DB: Save masked customer Message + timeline
    alt Opted out OR Human takeover active
        Orch-->>WASvc: Suppress AI reply
    else Active AI recovery
        Orch->>LLM: PII-masked prompt -> strict JSON
        LLM-->>Orch: { intent, language: "hinglish", entities, confidence }
        Orch->>Orch: Validate STOP, abuse, no-refund, IST date/slot, pincode
        Orch->>Rec: executeReattempt / Address / Prepaid / RTO / OptOut
        Rec->>DB: Upsert RecoveryAction (deterministic Idempotency-Key)
        Rec->>TMS: POST /v1/shipments/{awb}/... (with Idempotency-Key)
        TMS-->>Rec: 200 OK
        Rec->>DB: Transaction: update Action, Shipment status, Timeline
        Orch->>DB: Save AI confirmation Message
        WASvc->>Cust: Send WhatsApp reply (if live & not demo)
    end
```

---

## 5. Database Schema Overview (`prisma/schema.prisma`)

All 15 models reside in PostgreSQL (`public` schema), managed by Prisma 6.19.3:

| Model | Purpose | Key Indexes / Constraints |
| --- | --- | --- |
| `Shipment` | Core parcel record, encrypted & masked PII, status, `isDemo` | `@unique(awb)`, `[status, updatedAt]`, `[isDemo, updatedAt]`, `[reasonCode]`, `[brand]`, `[city]`, `[phoneHash]` |
| `NdrEvent` | Immutable NDR event log linked to `Shipment` | `@unique(ndrId)`, `[shipmentId, createdAt]` |
| `Conversation` | Customer chat state machine, language, takeover, opt-out, channel | `[status, updatedAt]`, `[shipmentId]` |
| `Message` | Masked messages, internal operator notes, delivery receipts | `@unique(externalMessageId)`, `[conversationId, createdAt]` |
| `RecoveryAction` | Idempotent TMS write-back ledger (`pending`, `succeeded`, `unknown_or_failed`) | `@unique(idempotencyKey)`, `[shipmentId, status]` |
| `ShipmentTimeline` | Append-only audit trail for every shipment/chat/write-back event | `[shipmentId, createdAt]` |
| `BrandConfig` | Per-brand tone, languages, allowed actions, templates, rules | `@unique(brandName)` |
| `CustomerPreference` | Cross-shipment language preference and global `STOP` opt-out | `@unique(phoneHash)` |
| `PincodeCheck` | Audit log of TMS pincode serviceability checks | `[pincode, checkedAt]` |
| `HumanAssignment` | Operator claim/assignment/resolution tracking | `[conversationId, status]` |
| `AgentExecution` | AI telemetry: intent, confidence, latency, tokens, cost (INR) | `[conversationId, createdAt]` |
| `SystemAuditLog` | Administrative/system audit events | `[entityType, createdAt]` |
| `IngestionRun` | Sync job summary (retrieved, new, duplicate, failed, cursor) | `startedAt` |
| `WhatsAppWebhookEvent` | Deduplication & replay ledger for Meta webhook deliveries | `@unique(dedupeKey)`, `[eventType, createdAt]` |
| `IntegrationConfig` | Encrypted WhatsApp & TMS sync configuration | `@unique(provider)` |

---

## 6. Directory Structure

```text
├── .github/workflows/ci.yml        # Automated CI: audit, Prisma, typecheck, test, build
├── architecture.md                 # This document (master architecture reference)
├── vercel.json                     # Vercel headers, runtime config, and cron schedule
├── prisma/schema.prisma            # 15-model PostgreSQL schema
├── supabase/migrations/            # Shared TMS rate limiter SQL RPC
├── scripts/                        # Demo seed, 200-conv simulator, eval, load benchmark
├── tests/
│   ├── unit/                       # PII, TMS, safety, validators, security helpers
│   ├── integration/                # Reliability (429/500/timeout/STOP) & WhatsApp/demo
│   ├── load/                       # k6 scripts (health, dashboard, shipments, stress, spike)
│   └── fixtures/                   # 300-conversation Dellivery pilot dataset
├── docs/                           # discovery, implementation-audit, whatsapp-setup,
│                                   # testing-guide, production-readiness, decisions, api
└── src/
    ├── middleware.ts               # HTTPS redirect, CORS, CSRF origin check, API rate limit
    ├── app/                        # Next.js App Router pages, SEO routes, & API handlers
    │   ├── dashboard/              # Operations KPIs, charts, filters, TMS sync, demo controls
    │   ├── dashboard/testing/      # QA simulation runner & CSV/JSON exports
    │   ├── shipments/              # Searchable/filterable table + [awb] detail timeline
    │   ├── conversations/          # 3-panel WhatsApp-style inbox + human takeover
    │   ├── chat/[conversationId]/  # Dedicated conversation view
    │   ├── settings/               # Brand config, WhatsApp onboarding, integration health
    │   ├── privacy/ & terms/       # Legal & compliance pages
    │   └── api/                    # REST routes & webhooks
    ├── components/                 # AppShell, CookieConsent, StatusBadge
    ├── lib/                        # agent/, tms/, whatsapp/, testing/, pii.ts, security.ts
    └── services/                   # ingestion, recovery, conversation, whatsapp, demo
```

---

## 7. Security, Privacy & Reliability Controls

| Layer | Control |
| --- | --- |
| **Transport & Headers** | HTTPS redirect in production, HSTS (`max-age=63072000; includeSubDomains; preload`), CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP` (`next.config.ts`). |
| **API Protection** | Per-IP sliding-window rate limiter, restrictive same-origin CORS, CSRF `Origin` validation on mutating routes (`src/middleware.ts`), Zod server-side input validation, `INTERNAL_API_SECRET` bearer protection on `/api/ndr/sync` and `/api/shipments/[awb]/*`, `ENABLE_EVAL_ROUTES` feature gate on `/api/eval/*`. |
| **Webhook Security** | Timing-safe HMAC-SHA256 `x-hub-signature-256` verification, decrypted timing-safe `hub.verify_token` verification, and `WhatsAppWebhookEvent` DB deduplication to stop replay attacks. |
| **Data & Secret Hygiene** | AES-256-GCM encryption for PII and stored WhatsApp tokens, `maskPii()` before Gemini calls and logs, `productionBrowserSourceMaps: false`, sanitized error responses (`src/lib/security.ts`), `.env` & `.env.local` gitignored. |
| **SSRF / Path Traversal** | `assertSafeOutboundUrl()`, `sanitizePathSegment()`, and `validateFileUpload()` utilities in `src/lib/security.ts`. |
| **Resilience** | 20s TMS request timeout, jittered exponential backoff on 5xx/network errors, `Retry-After` on 429, deterministic fallback intent extractor when Gemini is unavailable, Prisma `$transaction` atomic updates, and `/api/health` readiness endpoint. |

---

## 8. Deployment Topology & Operational Targets

- **Hosting:** Vercel (Node.js serverless functions for API routes, Edge runtime for `middleware.ts`, static optimization for legal/info pages).
- **Database:** Supabase PostgreSQL (use port `6543` transaction pooler with `?pgbouncer=true` in Vercel `DATABASE_URL`, and port `5432` session pooler in `DIRECT_URL` for Prisma CLI schema pushes/migrations).
- **Recommended Region Co-location:** Deploy Vercel functions in Mumbai (`bom1`) alongside a Supabase `ap-south-1` project to keep DB RTT low for India last-mile traffic (current baseline measured `eu-west-1` at ~180–250ms per RTT).
- **Background Jobs:** Compatible with Vercel serverless limits — NDR polling uses paginated bounded calls (`maxPages <= 10`) triggered by Vercel Cron (`/api/ndr/sync`) or operator click (`/api/tms/sync`), never long-lived background loops.
