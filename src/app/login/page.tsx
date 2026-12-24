import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, getSupabaseAuthConfig } from "@/lib/auth/session";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in securely to the ReRoute AI NDR recovery operations console.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }
  const sp = await searchParams;
  const { configured } = getSupabaseAuthConfig();

  return (
    <LoginForm
      nextPath={sp.next ?? "/dashboard"}
      authConfigured={configured}
      demoLoginEnabled={process.env.ENABLE_DEMO_LOGIN === "true"}
    />
  );
}
