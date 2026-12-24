import type { UserRole } from "@prisma/client";

export type AppRole = UserRole; // "ADMIN" | "OPERATIONS_MANAGER" | "OPERATOR"

export const ROLE_LABELS: Record<AppRole, string> = {
  ADMIN: "Admin",
  OPERATIONS_MANAGER: "Operations Manager",
  OPERATOR: "Operator",
};

export function hasRequiredRole(userRole: AppRole, allowed: readonly AppRole[]): boolean {
  return allowed.includes(userRole);
}

export function canAccessSettings(role: AppRole): boolean {
  return role === "ADMIN";
}

export function canAccessTesting(role: AppRole): boolean {
  return role === "ADMIN" || role === "OPERATIONS_MANAGER";
}

export function canSyncTms(role: AppRole): boolean {
  return role === "ADMIN" || role === "OPERATIONS_MANAGER";
}

export function canManageDemoData(role: AppRole, isDemoUser: boolean): boolean {
  return role === "ADMIN" && !isDemoUser;
}

export const ALL_ROLES: readonly AppRole[] = ["ADMIN", "OPERATIONS_MANAGER", "OPERATOR"] as const;
export const MANAGER_ROLES: readonly AppRole[] = ["ADMIN", "OPERATIONS_MANAGER"] as const;
export const ADMIN_ONLY: readonly AppRole[] = ["ADMIN"] as const;
