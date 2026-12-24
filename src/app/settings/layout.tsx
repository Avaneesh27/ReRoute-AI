import type { Metadata } from "next";
import { ProtectedGate } from "@/components/auth/ProtectedGate";

export const metadata: Metadata = {
  title: "Brand Config & Integration Health",
  description: "Configure per-brand AI policies, Meta WhatsApp Business Cloud API, and inspect live integration health.",
};

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedGate allowedRoles={["ADMIN"]} nextPath="/settings">
      {children}
    </ProtectedGate>
  );
}
