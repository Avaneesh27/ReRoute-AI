import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });
import { cleanupSimulationData, runConversationSimulation, type TestingMode } from "../src/lib/testing/simulator";

async function main() {
  const args = process.argv.slice(2);
  const countArg = args.find((a) => a.startsWith("--count="));
  const modeArg = args.find((a) => a.startsWith("--mode="));
  const persist = args.includes("--persist");
  const cleanup = args.includes("--cleanup");

  const count = countArg ? Number(countArg.split("=")[1]) : 200;
  const mode = (modeArg ? modeArg.split("=")[1] : "mock") as TestingMode;

  console.log(`Starting simulation: count=${count}, mode=${mode}, persist=${persist}`);
  const report = await runConversationSimulation({
    count,
    mode,
    persist,
    onProgress: (done, total) => {
      if (done % 50 === 0 || done === total) {
        console.log(`Progress: ${done}/${total}`);
      }
    },
  });

  if (persist && cleanup) {
    const deleted = await cleanupSimulationData(`${report.runId}-`);
    console.log(`Cleaned up ${deleted} simulated shipments.`);
  }

  console.log(
    JSON.stringify(
      {
        runId: report.runId,
        mode: report.mode,
        totalExecuted: report.totalExecuted,
        successful: report.successful,
        failed: report.failed,
        outcomeAccuracyPct: report.outcomeAccuracyPct,
        languageAccuracyPct: report.languageAccuracyPct,
        addressAccuracyPct: report.addressAccuracyPct,
        rescheduleAccuracyPct: report.rescheduleAccuracyPct,
        prepaidAccuracyPct: report.prepaidAccuracyPct,
        stopCompliancePct: report.stopCompliancePct,
        avgAiLatencyMs: report.avgAiLatencyMs,
        totalEstimatedCostInr: report.totalEstimatedCostInr,
        failureCategories: report.failureCategories,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
