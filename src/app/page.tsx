import React from "react";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/session";
import { LandingClient } from "@/components/landing/LandingClient";

export const metadata: Metadata = {
  title: "ReRoute AI — Every failed delivery deserves another chance",
  description:
    "ReRoute AI automates NDR resolution through intelligent multilingual WhatsApp conversations, helping logistics teams reduce RTO losses and recover more shipments.",
};

export default async function HomePage() {
  const user = await getCurrentUser();
  return <LandingClient isAuthenticated={Boolean(user)} />;
}
