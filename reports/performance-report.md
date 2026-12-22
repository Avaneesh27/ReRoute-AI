# Performance & Evaluation Report — Dellivery NDR Rescue

Generated: 2026-12-21T19:55:14.049Z
Target: `http://localhost:3012`
Max Tested Concurrency Meeting Thresholds (<5% error, P95 <2000 ms): **10 VUs**

## Conversation Evaluation Summary
- Mode: `mock`
- Total Executed: **200**
- Outcome Accuracy: **81.5%** (163/200)
- Language Accuracy: **96%**
- Avg AI Latency: **0 ms**
- Total Est. Cost: **₹0**

## Load Benchmark Results
| Concurrency | Endpoint | Requests | RPS | P50 | P95 | P99 | Error % |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | /api/health | 50 | 9.78 | 762.08 ms | 1850.67 ms | 1903.05 ms | 0% |
| 25 | /api/health | 125 | 21.23 | 919.85 ms | 2079.94 ms | 2148.12 ms | 0% |
| 50 | /api/health | 250 | 24.78 | 1852.2 ms | 2561.71 ms | 2841.44 ms | 0% |
| 100 | /api/health | 500 | 25.42 | 3691.34 ms | 4309.83 ms | 4644.92 ms | 0% |
