import fs from "node:fs";
import path from "node:path";

interface StageSummary {
  concurrency: number;
  endpoint: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  errorRatePct: number;
  rps: number;
  avgLatencyMs: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  aborted: boolean;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
}

async function runStage(baseUrl: string, endpoint: string, concurrency: number, requestsPerWorker: number): Promise<StageSummary> {
  const latencies: number[] = [];
  let okCount = 0;
  let failCount = 0;
  const start = Date.now();

  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      for (let i = 0; i < requestsPerWorker; i++) {
        const reqStart = performance.now();
        try {
          const res = await fetch(`${baseUrl}${endpoint}`, { cache: "no-store" });
          const elapsed = performance.now() - reqStart;
          latencies.push(elapsed);
          if (res.ok) okCount++;
          else failCount++;
        } catch {
          latencies.push(performance.now() - reqStart);
          failCount++;
        }
      }
    })
  );

  const durationSec = Math.max(0.001, (Date.now() - start) / 1000);
  const sorted = latencies.slice().sort((a, b) => a - b);
  const total = okCount + failCount;
  const errorRatePct = total > 0 ? Number(((failCount / total) * 100).toFixed(2)) : 0;
  const avgLatencyMs = sorted.length
    ? Number((sorted.reduce((a, b) => a + b, 0) / sorted.length).toFixed(2))
    : 0;

  return {
    concurrency,
    endpoint,
    totalRequests: total,
    successfulRequests: okCount,
    failedRequests: failCount,
    errorRatePct,
    rps: Number((total / durationSec).toFixed(2)),
    avgLatencyMs,
    p50LatencyMs: percentile(sorted, 50),
    p95LatencyMs: percentile(sorted, 95),
    p99LatencyMs: percentile(sorted, 99),
    aborted: errorRatePct > 10,
  };
}

async function main() {
  const baseUrl = (process.env.BASE_URL ?? "http://localhost:3012").replace(/\/$/, "");
  const isLocal = baseUrl.startsWith("http://localhost") || baseUrl.startsWith("http://127.0.0.1");
  if (!isLocal && process.env.ALLOW_NON_LOCAL_LOAD_TEST !== "true") {
    throw new Error(`Refusing non-local load benchmark (${baseUrl}) without ALLOW_NON_LOCAL_LOAD_TEST=true`);
  }

  const levels = [10, 25, 50, 100];
  const stages: StageSummary[] = [];
  let maxPassingConcurrency = 0;

  for (const c of levels) {
    const s = await runStage(baseUrl, "/api/health", c, 5);
    stages.push(s);
    if (s.errorRatePct < 5 && s.p95LatencyMs < 2000) {
      maxPassingConcurrency = c;
    }
    if (s.aborted) break;
  }

  const memMb = Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(2));
  const summary = {
    executedAt: new Date().toISOString(),
    targetBaseUrl: baseUrl,
    runner: "node-http-benchmark",
    maxTestedConcurrencyMeetingThresholds: maxPassingConcurrency,
    runnerMemoryRssMb: memMb,
    stages,
  };

  const reportsDir = path.resolve(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });
  fs.writeFileSync(path.join(reportsDir, "load-test-summary.json"), JSON.stringify(summary, null, 2), "utf8");

  let evalSummaryText = "Not yet run.";
  const evalPath = path.join(reportsDir, "conversation-evaluation.json");
  if (fs.existsSync(evalPath)) {
    const ev = JSON.parse(fs.readFileSync(evalPath, "utf8"));
    evalSummaryText = `- Mode: \`${ev.mode}\`\n- Total Executed: **${ev.totalExecuted}**\n- Outcome Accuracy: **${ev.outcomeAccuracyPct}%** (${ev.successful}/${ev.totalExecuted})\n- Language Accuracy: **${ev.languageAccuracyPct}%**\n- Avg AI Latency: **${ev.avgAiLatencyMs} ms**\n- Total Est. Cost: **₹${ev.totalEstimatedCostInr}**`;
  }

  const stageRows = stages
    .map(
      (s) =>
        `| ${s.concurrency} | ${s.endpoint} | ${s.totalRequests} | ${s.rps} | ${s.p50LatencyMs} ms | ${s.p95LatencyMs} ms | ${s.p99LatencyMs} ms | ${s.errorRatePct}% |`
    )
    .join("\n");

  const md = `# Performance & Evaluation Report — Dellivery NDR Rescue

Generated: ${summary.executedAt}
Target: \`${baseUrl}\`
Max Tested Concurrency Meeting Thresholds (<5% error, P95 <2000 ms): **${maxPassingConcurrency} VUs**

## Conversation Evaluation Summary
${evalSummaryText}

## Load Benchmark Results
| Concurrency | Endpoint | Requests | RPS | P50 | P95 | P99 | Error % |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
${stageRows}
`;

  fs.writeFileSync(path.join(reportsDir, "performance-report.md"), md, "utf8");
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
