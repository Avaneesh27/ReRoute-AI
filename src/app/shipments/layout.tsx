import type { Metadata } from "next";
import { ProtectedGate } from "@/components/auth/ProtectedGate";

export const metadata: Metadata = {
  title: "Shipments",
  description: "Search, filter, sort, and inspect NDR shipments with masked PII and full recovery timelines.",
};

export default function ShipmentsLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedGate nextPath="/shipments">{children}</ProtectedGate>;
}
