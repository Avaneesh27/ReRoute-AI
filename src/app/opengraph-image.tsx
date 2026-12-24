import { ImageResponse } from "next/og";

export const alt = "ReRoute AI — Dellivery NDR Rescue Operations Console";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#0f172a",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "12px",
              background: "#0284c7",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            RR
          </div>
          <div style={{ fontSize: "28px", fontWeight: 600, letterSpacing: "0.06em" }}>
            REROUTE AI · DELLIVERY
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.1 }}>
            AI-Powered NDR Recovery &amp; RTO Prevention
          </div>
          <div style={{ fontSize: "28px", color: "#94a3b8" }}>
            Multilingual WhatsApp orchestration · Idempotent TMS write-backs · Live Ops Console
          </div>
        </div>
        <div style={{ display: "flex", gap: "36px", fontSize: "22px", color: "#38bdf8" }}>
          <span>English · Hindi · Hinglish · Tamil</span>
          <span>AES-256-GCM PII Protection</span>
          <span>STOP Compliant</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
