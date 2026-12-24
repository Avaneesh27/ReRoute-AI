import type { Metadata } from "next";
import { ProtectedGate } from "@/components/auth/ProtectedGate";

export const metadata: Metadata = {
  title: "Customer Chat",
  description: "Active customer recovery conversation thread with operator takeover and AI telemetry.",
};

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedGate nextPath="/conversations">{children}</ProtectedGate>;
}
