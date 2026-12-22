# Architecture — Dellivery NDR Rescue

## System Overview
Dellivery NDR Rescue is a Next.js App Router application backed by Supabase PostgreSQL (via Prisma ORM), integrating with the Dellivery TMS sandbox and Google Gemini API.

```
[Dellivery TMS] <--(Rate-limited + Idempotent Client)--> [Next.js API / Workers]
                                                                |
[Ops Console & Chat UI] <---> [Service Layer] <---> [Supabase PostgreSQL (Prisma)]
                                    |
                            [Gemini Intent + Reply]
                         (PII-masked prompts + Zod)
```

## Core Layers
1. **TMS Integration (`src/lib/tms/`)**:
   - `TmsClient`: Bearer auth, 20s request timeout, exponential backoff + jitter on 5xx/network errors, `Retry-After` on 429, deterministic `Idempotency-Key` headers on all POST writes.
   - `rate-limiter.ts`: Shared 30 req/min/key limiter via Supabase RPC (`consume_tms_rate_limit`) with in-memory fallback when Supabase RPC is unavailable in local/test mode.
2. **Database & Security (`prisma/`, `src/lib/pii.ts`)**:
   - Normalized 13-model schema (`Shipment`, `NdrEvent`, `Conversation`, `Message`, `RecoveryAction`, `ShipmentTimeline`, `BrandConfig`, `CustomerPreference`, `PincodeCheck`, `HumanAssignment`, `AgentExecution`, `SystemAuditLog`, `IngestionRun`).
   - AES-256-GCM encryption at rest for customer name, phone, address line 1, landmark, and pincode.
   - `maskPii()` strips phone numbers and pincodes before any LLM prompt or audit log.
3. **Deterministic Conversation State Machine (`src/lib/agent/`)**:
   - Gemini extracts structured intent, language (`en`, `hi`, `hinglish`, `ta`), and entities validated by Zod.
   - The deterministic state machine validates business rules (today–3 days IST, no Sundays, valid slots, pincode serviceability, STOP opt-out, no refund/discount promises) and triggers TMS write-backs only when all required fields are validated.
4. **Operations Console (`src/app/`)**:
   - `/dashboard`, `/shipments`, `/conversations`, `/chat/[conversationId]`, `/settings`.
