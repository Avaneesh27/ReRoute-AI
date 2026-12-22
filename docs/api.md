# API Reference — Dellivery NDR Rescue

## Internal & Operations Endpoints
- `GET /api/health` — Database connectivity and service status check.
- `POST /api/ndr/sync?page=1&max_pages=5` — Protected by `INTERNAL_API_SECRET`. Polls TMS `/v1/ndr` and upserts shipments, NDR events, timeline entries, and ingestion run metrics.
- `POST /api/shipments/[awb]/reattempt` — Validates today..+3 days IST (excluding Sunday) and slot (`morning|afternoon|evening`), then idempotently schedules re-attempt on TMS.
- `POST /api/shipments/[awb]/address` — Validates 6-digit pincode serviceability via TMS `/v1/pincodes/{pincode}` before idempotently updating address on TMS.

## Automated Evaluation Endpoints (gated by `ENABLE_EVAL_ROUTES=true`)
- `POST /api/eval/conversations`
  - Request: `{ "awb": "SHIPMENT_AWB", "tms_api_key": "TMS_SANDBOX_KEY" }`
  - Response: `{ "conversation_id": "...", "messages": [{ "text": "..." }] }`
- `POST /api/eval/conversations/[id]/messages`
  - Request: `{ "text": "Customer response" }`
  - Response: `{ "messages": [{ "text": "..." }] }`
