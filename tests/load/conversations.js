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
  const listRes = http.get(`${BASE_URL}/api/conversations?filter=all`);
  check(listRes, { "conversations list 200": (r) => r.status === 200 });

  if (listRes.status === 200) {
    try {
      const parsed = JSON.parse(listRes.body);
      const firstId = parsed?.items?.[0]?.id;
      if (firstId) {
        const detailRes = http.get(`${BASE_URL}/api/conversations/${encodeURIComponent(firstId)}`);
        check(detailRes, { "conversation detail 200": (r) => r.status === 200 });
      }
    } catch {
      // ignore empty db
    }
  }
  sleep(1);
}
