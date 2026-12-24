# Production Readiness Checklist — ReRoute AI (115 Items)

Legend:
- **Implemented (Code)**: Built in this repository.
- **Verified**: Executed and verified in this environment.
- **Manual / Cloud Action**: Requires account-level configuration in Vercel, Supabase, Meta, GCP, or DNS.
- **N/A (Current Scope)**: Feature does not exist in this app yet (e.g. user password login, file upload UI, payment gateway checkout).

---

## 1. Legal, Security and Secrets (1–30)
| # | Item | Status | Notes |
| --- | --- | --- | --- |
| 1 | Privacy Policy page | Implemented (Code) | `/privacy` (`src/app/privacy/page.tsx`) |
| 2 | Terms & Conditions page | Implemented (Code) | `/terms` (`src/app/terms/page.tsx`) |
| 3 | Remove secrets from frontend | Verified | Only `NEXT_PUBLIC_SITE_URL` is exposed client-side; all keys are server-only. |
| 4 | Force HTTPS across website | Implemented (Code) | `src/middleware.ts` 308 redirect + CSP `upgrade-insecure-requests` |
| 5 | Cookie consent banner | Implemented (Code) | `src/components/shared/CookieConsent.tsx` (Essential Only / Accept All) |
| 6 | Security headers (CSP, HSTS, etc.) | Implemented (Code) | `next.config.ts` & `vercel.json` |
| 7 | Dependency vulnerability scan | Verified | `npm audit`: 10 total (2 critical vitest/tinypool dev-only, 6 high prisma/zod/postcss, 2 moderate next/vitest); major upgrades intentionally deferred to avoid breaking changes. |
| 8 | Secure env vars & prod secrets | Implemented (Code) | `.env` & `.env.local` gitignored; sanitized `.env.example` |
| 9 | Remove default credentials | Verified | No hardcoded passwords or default accounts in repo. |
| 10 | Restrictive CORS policy | Implemented (Code) | `src/middleware.ts` same-origin default + `ALLOWED_CORS_ORIGINS` allowlist |
| 11 | Prevent XSS | Implemented (Code) | React auto-escaping + strict CSP; no `dangerouslySetInnerHTML`. |
| 12 | Prevent CSRF | Implemented (Code) | `Origin` check on mutating `/api/*` routes in `src/middleware.ts` |
| 13 | Prevent path traversal | Implemented (Code) | `sanitizePathSegment()` in `src/lib/security.ts` |
| 14 | Prevent SSRF | Implemented (Code) | `assertSafeOutboundUrl()` in `src/lib/security.ts` |
| 15–17 | Password reset / sessions / JWT | Manual / Cloud Action | Add Supabase Auth or NextAuth RBAC before public multi-tenant exposure. |
| 18 | Verify webhook signatures & replay | Implemented (Code) | Timing-safe HMAC + decrypted `verify_token` + `WhatsAppWebhookEvent` dedupe |
| 19–20 | AuthN/AuthZ & IDOR/BOLA | Partial / Manual | `INTERNAL_API_SECRET` protects `/api/ndr/sync` & `/api/shipments/[awb]/*`; add operator session auth before public launch. |
| 21 | Server-side input validation | Implemented (Code) | Zod schemas on API routes |
| 22 | Protect sensitive info in logs | Implemented (Code) | `maskPii()` + `safeApiError()` |
| 23 | Disable production source maps | Implemented (Code) | `productionBrowserSourceMaps: false` in `next.config.ts` |
| 24 | API rate limiting | Implemented (Code) | Per-IP limiter in `src/middleware.ts` + shared DB TMS limiter (`30/min`) |
| 25–26 | API usage limits & spending caps | Manual / Cloud Action | Configure billing caps in Google Cloud / AI Studio, Vercel, Supabase, and Meta. |
| 27 | File upload validation | Implemented (Code) | `validateFileUpload()` utility in `src/lib/security.ts` (no public upload endpoint yet). |
| 28–30 | Duplicate forms/payments | Implemented (Code) | Disabled busy buttons on forms + deterministic `Idempotency-Key` on TMS writes; no in-app payment checkout exists (prepaid link comes from TMS). |

## 2. SEO and Discoverability (31–42)
- **Implemented (Code)**: Unique meta titles & descriptions via root + route `layout.tsx` files (#31, #32, #42), dynamic Open Graph image `src/app/opengraph-image.tsx` (#33), SVG favicon `src/app/icon.svg` (#34), `src/app/sitemap.ts` (#35), `src/app/robots.ts` (#36), `aria-label`/alt attributes (#37), clean navigation & footer links (#38–#40), custom `src/app/not-found.tsx` (#41).

## 3. Performance and Optimization (43–55)
- **Implemented (Code)**: `images.formats: ["image/avif", "image/webp"]` (#43), `next/font/google` (`Inter` with `display: "swap"`) (#44), `compress: true` (#49), immutable static asset caching in `vercel.json` (#47), paginated `/api/shipments` (#50), 15-model indexed Prisma schema (#52).
- **Manual / Cloud Action**: Run Lighthouse / PageSpeed Insights after deploying to Vercel (#45–#46).

## 4. UI, UX and Accessibility (56–79)
- **Implemented (Code)**: Improved contrast, `overflow-x-hidden` mobile layout, responsive drawer with overlay + Escape close, skip-to-content link, semantic `<header>/<nav>/<main>/<footer>`, `aria-current="page"`, clickable logo linking to `/`, clickable `mailto:` and `tel:` links, dynamic copyright year in footer, loading/empty/error/success states, and `src/app/error.tsx`.

## 5. API, Backend and Reliability (80–92)
- **Implemented (Code)**: 20s TMS timeout, exponential backoff + jitter, `Retry-After` on 429, `safeApiError()` centralized error handling, Prisma `$transaction` writes, idempotency keys, `/api/health`, `/api/integrations/health`, and concurrency tests.
- **Manual / Cloud Action**: Connect Sentry/Datadog (#83) and BetterStack/UptimeRobot (#84) to `/api/health`.

## 6. Database, Data Integrity and Recovery (93–100)
- **Manual / Cloud Action**: Enable Supabase Point-in-Time Recovery (PITR) & automated daily backups (#93), run periodic restore drills (#94), review DB least-privilege roles (#95), verify disaster recovery & rollback runbooks (#96–#97). Retention policy (180 days) documented in `/privacy` (#99).

## 7. Testing and Deployment (101–115)
- **Implemented (Code)**: `.github/workflows/ci.yml` (#103–#104), `vercel.json` (#105), Vitest unit/integration/reliability suites (#104, #114), 200-conversation simulator, k6 scripts (`tests/load/`).
- **Manual / Cloud Action**: Authenticate Vercel CLI (`npx vercel login`), add production env vars, configure custom domain/DNS/SSL (#106–#107), and run staging smoke tests (#102, #109).
