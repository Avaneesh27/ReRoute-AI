import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireApiAuth } from "@/lib/auth/session";
import {
  runConversationSimulation,
  type SimulationReport,
  type TestingMode,
} from "@/lib/testing/simulator";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RunState {
  status: "idle" | "running" | "completed" | "stopped" | "failed";
  mode: TestingMode;
  done: number;
  total: number;
  logs: string[];
  stopRequested: boolean;
  report: SimulationReport | null;
  error?: string;
}

const globalState = globalThis as unknown as { __simRunState?: RunState };
if (!globalState.__simRunState) {
  globalState.__simRunState = {
    status: "idle",
    mode: "mock",
    done: 0,
    total: 0,
    logs: [],
    stopRequested: false,
    report: null,
  };
}

function readLatestReportFromDisk(): SimulationReport | null {
  const filePath = path.resolve(process.cwd(), "reports/conversation-evaluation.json");
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as SimulationReport;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(MANAGER_ROLES);
  if (auth.errorResponse) return auth.errorResponse;

  const sp = new URL(request.url).searchParams;
  const download = sp.get("download");

  if (download === "csv") {
    const csvPath = path.resolve(process.cwd(), "reports/conversation-evaluation.csv");
    if (!fs.existsSync(csvPath)) {
      return NextResponse.json({ error: "No CSV report generated yet." }, { status: 404 });
    }
    const content = fs.readFileSync(csvPath, "utf8");
    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=\"conversation-evaluation.csv\"",
      },
    });
  }

  if (download === "json") {
    const jsonPath = path.resolve(process.cwd(), "reports/conversation-evaluation.json");
    if (!fs.existsSync(jsonPath)) {
      return NextResponse.json({ error: "No JSON report generated yet." }, { status: 404 });
    }
    const content = fs.readFileSync(jsonPath, "utf8");
    return new NextResponse(content, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": "attachment; filename=\"conversation-evaluation.json\"",
      },
    });
  }

  const state = globalState.__simRunState!;
  const report = state.report ?? readLatestReportFromDisk();

  return NextResponse.json({
    status: state.status,
    mode: state.mode,
    done: state.done,
    total: state.total,
    logs: state.logs.slice(-50),
    error: state.error,
    report,
  });
}

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    count: z.number().int().min(1).max(300).default(200),
    mode: z.enum(["mock", "ai_quality", "staging"]).default("mock"),
    persist: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("stop"),
  }),
]);

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(MANAGER_ROLES);
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const state = globalState.__simRunState!;
  if (parsed.data.action === "stop") {
    state.stopRequested = true;
    state.logs.push(`[${new Date().toISOString()}] Stop requested by operator.`);
    return NextResponse.json({ ok: true, status: state.status });
  }

  if (state.status === "running") {
    return NextResponse.json({ error: "A simulation run is already in progress." }, { status: 409 });
  }

  const { count, mode, persist } = parsed.data;
  if (auth.user.isDemo && (mode !== "mock" || persist)) {
    return NextResponse.json(
      { error: "Demo users can only run isolated mock simulations without DB persistence." },
      { status: 403 }
    );
  }
  state.status = "running";
  state.mode = mode;
  state.done = 0;
  state.total = count;
  state.stopRequested = false;
  state.error = undefined;
  state.logs = [`[${new Date().toISOString()}] Starting ${count} conversations in ${mode} mode...`];

  void runConversationSimulation({
    count,
    mode,
    persist,
    shouldStop: () => state.stopRequested,
    onProgress: (done, total, latest) => {
      state.done = done;
      state.total = total;
      if (!latest.passed || done % 20 === 0 || done === total) {
        state.logs.push(
          `[${done}/${total}] ${latest.conversationId} (${latest.expectedLanguage}) -> ${latest.predictedAction} [${latest.passed ? "PASS" : "FAIL"}]`
        );
      }
    },
  })
    .then((report) => {
      state.report = report;
      state.status = report.aborted ? "stopped" : "completed";
      state.logs.push(
        `[${new Date().toISOString()}] Finished: ${report.successful}/${report.totalExecuted} passed (${report.outcomeAccuracyPct}%).`
      );
    })
    .catch((err) => {
      state.status = "failed";
      state.error = err instanceof Error ? err.message : "Simulation failed";
      state.logs.push(`[ERROR] ${state.error}`);
    });

  return NextResponse.json({ ok: true, status: "running" });
}
