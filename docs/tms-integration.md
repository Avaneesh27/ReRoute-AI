# TMS integration contract

Base URL: `https://d2fx6o52qv8n2b.cloudfront.net`

Authentication: `Authorization: Bearer <key>`

Limit: 30 requests/minute/key. On 429, honor `Retry-After`. Retry transient 5xx/network failures. All write calls accept `Idempotency-Key`.

The adapter currently covers the documented endpoint paths. The sandbox docs are intentionally thin; verify actual response bodies in the tenant before locking response types.
