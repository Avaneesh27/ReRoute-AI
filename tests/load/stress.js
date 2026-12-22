import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, DEFAULT_THRESHOLDS, RAMP_STAGES, assertLocalOrApprovedTarget } from "./config.js";

assertLocalOrApprovedTarget();

export const options = {
  stages: RAMP_STAGES,
  thresholds: DEFAULT_THRESHOLDS,
};

export default function () {
  const res = http.get(`${BASE_URL}/api/dashboard`);
  check(res, { "status 200": (r) => r.status === 200 });
  sleep(0.5);
}
