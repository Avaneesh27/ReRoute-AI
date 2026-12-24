import type { Metadata } from "next";
import { ProtectedGate } from "@/components/auth/ProtectedGate";

export const metadata: Metadata = {
  title: "Human Takeover Queue",
  description: "Claim, assign, reply manually, and resolve escalated NDR customer conversations.",
};

export default function HumanTakeoverLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedGate nextPath="/human-takeover">{children}</ProtectedGate>;
}
