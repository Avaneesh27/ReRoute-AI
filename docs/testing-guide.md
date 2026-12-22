# Dellivery NDR Rescue — QA, Simulation & Load Testing Guide

## 1. Running Conversation Simulations (200 Conversations)
```powershell
# Default 200-conversation deterministic mock simulation
npm run test:simulation:200

# Quick 20-conversation simulation
npm run test:simulation

# AI Quality mode (uses GEMINI_API_KEY from .env.local)
npx tsx scripts/simulate-conversations.ts --count=150 --mode=ai_quality

# Staging mode with DB persistence and automatic SIM-* cleanup
npx tsx scripts/simulate-conversations.ts --count=50 --mode=staging --persist --cleanup
```

Reports are written to:
- `reports/conversation-evaluation.json`
- `reports/conversation-evaluation.csv`

You can also run, stop, inspect failures, and download reports in the browser at `/dashboard/testing`.

## 2. Running k6 Load Tests on Windows PowerShell
Install k6 (`winget install k6 --source winget`), start the Next.js server (`npm run build && npm run start`), and run:

```powershell
$env:BASE_URL="http://localhost:3000"
npm run test:load:health
npm run test:load:dashboard
npm run test:load:mixed
npm run test:load:stress
```

All k6 scripts in `tests/load/` refuse to run against non-localhost URLs unless `ALLOW_NON_LOCAL_LOAD_TEST=true` is explicitly set.

## 3. Testing Modes
- **Mock Mode (`--mode=mock`)**: Isolates from Gemini and external TMS. Tests deterministic state machine, safety rules, and DB/API performance.
- **AI Quality Mode (`--mode=ai_quality`)**: Calls Gemini (`gemini-2.5-flash`) with PII-masked prompts, measuring outcome accuracy, token cost, and latency.
- **Staging Integration Mode (`--mode=staging`)**: Uses Supabase PostgreSQL and the Dellivery TMS sandbox while honoring the 30 req/min/key rate limiter.

## 4. Avoiding TMS Rate-Limit Breaches
- Never point k6 load tests at `/api/ndr/sync` or `/api/eval/*` against the external TMS sandbox.
- All TMS writes go through `src/lib/tms/rate-limiter.ts` (30 req/min/key via Supabase RPC `consume_tms_rate_limit`).

## 5. Interpreting Performance Reports
- `reports/performance-report.md` and `reports/load-test-summary.json` report actual measured RPS, P50/P95/P99 latency, error rate, and the highest tested concurrency meeting `<5%` error rate and `<2000ms` P95 latency.
