import type { Metadata } from "next";
import { ProtectedGate } from "@/components/auth/ProtectedGate";

export const metadata: Metadata = {
  title: "QA & Conversation Testing",
  description: "Run 200-conversation multilingual evaluations, inspect failures, and export CSV/JSON reports.",
};

export default function TestingLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedGate allowedRoles={["ADMIN", "OPERATIONS_MANAGER"]} nextPath="/testing">
      {children}
    </ProtectedGate>
  );
}
