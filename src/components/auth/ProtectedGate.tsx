import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export async function ProtectedGate({
  children,
  allowedRoles,
  nextPath,
}: {
  children: React.ReactNode;
  allowedRoles?: readonly ("ADMIN" | "OPERATIONS_MANAGER" | "OPERATOR")[];
  nextPath: string;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <main className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-600">Access Restricted</p>
          <h1 className="mt-2 text-xl font-semibold text-slate-900">Insufficient Permissions</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your current role (<strong>{user.role.replaceAll("_", " ")}</strong>) does not have access to this module.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-block rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Return to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
