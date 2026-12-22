import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, DEFAULT_THRESHOLDS, assertLocalOrApprovedTarget } from "./config.js";

assertLocalOrApprovedTarget();

export const options = {
  stages: [
    { duration: "15s", target: 10 },
    { duration: "20s", target: 25 },
    { duration: "20s", target: 50 },
    { duration: "10s", target: 0 },
  ],
  thresholds: DEFAULT_THRESHOLDS,
};

export default function () {
  const res = http.get(`${BASE_URL}/api/dashboard`);
  check(res, {
    "dashboard status 200": (r) => r.status === 200,
    "has kpis": (r) => r.body && r.body.includes("totalNdrs"),
  });
  sleep(1);
}
