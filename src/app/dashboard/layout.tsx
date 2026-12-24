import type { Metadata } from "next";
import { ProtectedGate } from "@/components/auth/ProtectedGate";

export const metadata: Metadata = {
  title: "Operations Dashboard",
  description: "Monitor live NDR volume, rescue rates, RTO cost savings, charts, and TMS sync status.",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedGate nextPath="/dashboard">{children}</ProtectedGate>;
}
