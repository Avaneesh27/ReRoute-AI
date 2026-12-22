import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, DEFAULT_THRESHOLDS, assertLocalOrApprovedTarget } from "./config.js";

assertLocalOrApprovedTarget();

export const options = {
  stages: [
    { duration: "15s", target: 10 },
    { duration: "20s", target: 25 },
    { duration: "25s", target: 50 },
    { duration: "25s", target: 100 },
    { duration: "15s", target: 0 },
  ],
  thresholds: DEFAULT_THRESHOLDS,
};

export default function () {
  const roll = Math.random();
  if (roll < 0.25) {
    const r = http.get(`${BASE_URL}/api/health`);
    check(r, { "health 200": (res) => res.status === 200 });
  } else if (roll < 0.55) {
    const r = http.get(`${BASE_URL}/api/dashboard`);
    check(r, { "dashboard 200": (res) => res.status === 200 });
  } else if (roll < 0.8) {
    const r = http.get(`${BASE_URL}/api/shipments?page=1&perPage=20`);
    check(r, { "shipments 200": (res) => res.status === 200 });
  } else {
    const r = http.get(`${BASE_URL}/api/conversations?filter=all`);
    check(r, { "conversations 200": (res) => res.status === 200 });
  }
  sleep(0.5);
}
