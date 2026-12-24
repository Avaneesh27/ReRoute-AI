"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  MessageSquare,
  UserCheck,
  Settings,
  Search,
  ShieldCheck,
  FlaskConical,
  Menu,
  X,
  LogOut,
  ChevronDown,
} from "lucide-react";

interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "OPERATIONS_MANAGER" | "OPERATOR";
  isDemo: boolean;
}

const ROLE_LABELS: Record<UserInfo["role"], string> = {
  ADMIN: "Admin",
  OPERATIONS_MANAGER: "Ops Manager",
  OPERATOR: "Operator",
};

const NAV_ITEMS = [
  { href: "/dashboard", label: "Operations Dashboard", icon: LayoutDashboard, minRoles: ["ADMIN", "OPERATIONS_MANAGER", "OPERATOR"] },
  { href: "/shipments", label: "Shipments", icon: Package, minRoles: ["ADMIN", "OPERATIONS_MANAGER", "OPERATOR"] },
  { href: "/conversations", label: "Conversations", icon: MessageSquare, minRoles: ["ADMIN", "OPERATIONS_MANAGER", "OPERATOR"] },
  { href: "/human-takeover", label: "Human Takeover", icon: UserCheck, minRoles: ["ADMIN", "OPERATIONS_MANAGER", "OPERATOR"] },
  { href: "/testing", label: "QA & Testing", icon: FlaskConical, minRoles: ["ADMIN", "OPERATIONS_MANAGER"] },
  { href: "/settings", label: "Brand & System Config", icon: Settings, minRoles: ["ADMIN"] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => null);
  }, []);

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/shipments?q=${encodeURIComponent(search.trim())}`);
    }
  };

  const visibleNav = user
    ? NAV_ITEMS.filter((item) => item.minRoles.includes(user.role))
    : NAV_ITEMS.filter((item) => item.href !== "/settings");

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] flex overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#0f172a] focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0f172a] text-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-3 focus:outline-none">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500 text-sm font-bold text-white"
            >
              RR
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-white">REROUTE AI</p>
              <p className="text-[11px] text-slate-300">Dellivery NDR Rescue</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded p-1 text-slate-300 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-slate-800 text-white"
                    : "text-slate-200 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-2 rounded-lg bg-slate-800/80 px-3 py-2 text-xs text-slate-200">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>PII Masked · Idempotent TMS</span>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-slate-700 hover:bg-slate-100"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <form onSubmit={onSearchSubmit} role="search" className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <label htmlFor="global-shipment-search" className="sr-only">
                Search shipments by AWB, brand, or city
              </label>
              <input
                id="global-shipment-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search AWB, brand, or city..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user?.isDemo && (
              <span className="hidden sm:inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                DEMO MODE
              </span>
            )}

            {/* User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs hover:bg-slate-50"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f172a] text-[10px] font-bold text-white">
                  {user ? user.fullName.slice(0, 2).toUpperCase() : "RR"}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="font-semibold text-slate-900 max-w-[140px] truncate">
                    {user?.fullName ?? "Account"}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {user ? ROLE_LABELS[user.role] : "Loading..."}
                  </p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg text-xs z-40"
                >
                  {user && (
                    <div className="px-2.5 py-2 border-b border-slate-100 mb-1">
                      <p className="font-semibold text-slate-900 truncate">{user.fullName}</p>
                      <p className="text-slate-500 truncate">{user.email}</p>
                      <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                        Role: {ROLE_LABELS[user.role]}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void onLogout()}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-rose-700 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto min-w-0">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-4 text-xs text-slate-600">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <p>© {year} Dellivery Logistics · ReRoute AI. All rights reserved.</p>
            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4">
              <Link href="/privacy" className="hover:text-slate-900 underline-offset-2 hover:underline">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-slate-900 underline-offset-2 hover:underline">
                Terms &amp; Conditions
              </Link>
              <a href="mailto:support@dellivery.in" className="hover:text-slate-900 underline-offset-2 hover:underline">
                support@dellivery.in
              </a>
              <a href="tel:+911244000000" className="hover:text-slate-900 underline-offset-2 hover:underline">
                +91 124 400 0000
              </a>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
