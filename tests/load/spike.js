import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, DEFAULT_THRESHOLDS, assertLocalOrApprovedTarget } from "./config.js";

assertLocalOrApprovedTarget();

export const options = {
  stages: [
    { duration: "10s", target: 10 },
    { duration: "10s", target: 150 },
    { duration: "20s", target: 150 },
    { duration: "10s", target: 10 },
    { duration: "10s", target: 0 },
  ],
  thresholds: DEFAULT_THRESHOLDS,
};

export default function () {
  const res = http.get(`${BASE_URL}/api/health`);
  check(res, { "health 200": (r) => r.status === 200 });
  sleep(0.3);
}
