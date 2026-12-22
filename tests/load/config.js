export const BASE_URL = (__ENV.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

export function assertLocalOrApprovedTarget() {
  const isLocal =
    BASE_URL.startsWith("http://localhost") || BASE_URL.startsWith("http://127.0.0.1");
  if (!isLocal && __ENV.ALLOW_NON_LOCAL_LOAD_TEST !== "true") {
    throw new Error(
      `Refusing to run load test against non-local target (${BASE_URL}) without ALLOW_NON_LOCAL_LOAD_TEST=true`
    );
  }
}

export const DEFAULT_THRESHOLDS = {
  http_req_failed: [{ threshold: "rate<0.05", abortOnFail: true, delayAbortEval: "15s" }],
  http_req_duration: ["p(95)<2000", "p(99)<4000"],
};

export const RAMP_STAGES = [
  { duration: "15s", target: 10 },
  { duration: "20s", target: 25 },
  { duration: "20s", target: 50 },
  { duration: "20s", target: 100 },
  { duration: "20s", target: 150 },
  { duration: "20s", target: 200 },
  { duration: "15s", target: 0 },
];
