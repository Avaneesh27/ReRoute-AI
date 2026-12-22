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
  const listRes = http.get(`${BASE_URL}/api/shipments?page=1&perPage=20`);
  check(listRes, { "shipments list 200": (r) => r.status === 200 });

  if (listRes.status === 200) {
    try {
      const parsed = JSON.parse(listRes.body);
      const firstAwb = parsed?.items?.[0]?.awb;
      if (firstAwb) {
        const detailRes = http.get(`${BASE_URL}/api/shipments/${encodeURIComponent(firstAwb)}`);
        check(detailRes, { "shipment detail 200": (r) => r.status === 200 });
      }
    } catch {
      // ignore parse errors on empty db
    }
  }
  sleep(1);
}
