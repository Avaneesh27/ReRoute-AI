# Architecture & Engineering Decisions

## ADR-001: Deterministic State Machine + LLM Intent Extraction
- **Decision**: Use Gemini exclusively for structured JSON intent/entity extraction and multilingual phrasing, while a deterministic TypeScript state machine owns state transitions, validation, and TMS write-backs.
- **Rationale**: Prevents hallucinated tool calls, enforces strict business rules (no Sundays, 3-day window, pincode serviceability, STOP opt-out, no refund/discount promises), and guarantees idempotent TMS writes.

## ADR-002: Shared Supabase Rate Limiter for TMS
- **Decision**: Enforce the 30 req/min/key TMS limit via a PostgreSQL RPC (`consume_tms_rate_limit`) rather than process-local memory.
- **Rationale**: Vercel serverless functions scale across isolated instances; a shared DB window prevents concurrent requests from breaching the 30 req/min quota.

## ADR-003: Deterministic Idempotency Keys & Write Reconciliation
- **Decision**: Persist `RecoveryAction` before calling TMS using deterministic keys (`action:awb:...` or SHA-256 of canonical payload).
- **Rationale**: The TMS sandbox can drop responses after executing a write. Retrying with the exact same `Idempotency-Key` prevents duplicate courier bookings.

## ADR-004: PII Encryption at Rest & Redaction Before AI
- **Decision**: Encrypt customer name, phone, address, landmark, and pincode with AES-256-GCM; mask phone numbers and pincodes before sending prompts to Gemini or writing logs.
- **Rationale**: Complies with client legal constraints prohibiting customer phone numbers and addresses in third-party AI logs.
