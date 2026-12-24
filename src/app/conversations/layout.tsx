import type { Metadata } from "next";
import { ProtectedGate } from "@/components/auth/ProtectedGate";

export const metadata: Metadata = {
  title: "Conversations & Human Takeover",
  description: "Three-panel WhatsApp-style inbox for live customer recovery, operator takeover, and internal notes.",
};

export default function ConversationsLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedGate nextPath="/conversations">{children}</ProtectedGate>;
}
