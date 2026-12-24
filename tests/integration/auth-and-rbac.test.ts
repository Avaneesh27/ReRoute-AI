import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import {
  canAccessSettings,
  canAccessTesting,
  canManageDemoData,
  canSyncTms,
  hasRequiredRole,
} from "@/lib/auth/roles";
import * as sessionMod from "@/lib/auth/session";
import { GET as getDashboard } from "@/app/api/dashboard/route";
import { GET as getShipments } from "@/app/api/shipments/route";
import { GET as getBrands, POST as saveBrand } from "@/app/api/settings/brands/route";
import { GET as getTmsSync, POST as triggerTmsSync } from "@/app/api/tms/sync/route";
import { GET as getDemoStats } from "@/app/api/demo/route";
import { GET as getShipmentDetail } from "@/app/api/shipments/[awb]/route";
import { POST as runSimulation } from "@/app/api/testing/simulations/route";
import { POST as demoLogin } from "@/app/api/auth/demo/route";
import { POST as submitDemoRequest } from "@/app/api/demo-requests/route";
import { prisma } from "@/lib/prisma";

describe("RBAC Role Matrix", () => {
  it("enforces Admin / Operations Manager / Operator permissions", () => {
    expect(canAccessSettings("ADMIN")).toBe(true);
    expect(canAccessSettings("OPERATIONS_MANAGER")).toBe(false);
    expect(canAccessSettings("OPERATOR")).toBe(false);

    expect(canAccessTesting("ADMIN")).toBe(true);
    expect(canAccessTesting("OPERATIONS_MANAGER")).toBe(true);
    expect(canAccessTesting("OPERATOR")).toBe(false);

    expect(canSyncTms("OPERATIONS_MANAGER")).toBe(true);
    expect(canSyncTms("OPERATOR")).toBe(false);

    expect(canManageDemoData("ADMIN", false)).toBe(true);
    expect(canManageDemoData("ADMIN", true)).toBe(false);
    expect(hasRequiredRole("OPERATOR", ["ADMIN", "OPERATIONS_MANAGER"])).toBe(false);
  });
});

describe("Protected API Route Authorization", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.ENABLE_DEMO_LOGIN;
  });

  it("returns 401 when calling dashboard API without authentication", async () => {
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({
      errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    });
    const res = await getDashboard(new NextRequest("http://localhost:3000/api/dashboard"));
    expect(res.status).toBe(401);
  });

  it("returns 401 when calling shipments API without authentication", async () => {
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({
      errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    });
    const res = await getShipments(new NextRequest("http://localhost:3000/api/shipments"));
    expect(res.status).toBe(401);
  });

  it("returns 403 when OPERATOR tries to access admin brand settings", async () => {
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({
      errorResponse: NextResponse.json({ error: "Insufficient permissions." }, { status: 403 }),
    });
    const res = await getBrands();
    expect(res.status).toBe(403);
  });

  it("returns 403 when demo user tries to modify brand config or trigger real TMS sync", async () => {
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({
      user: {
        id: "demo-1",
        email: "demo@dellivery.in",
        fullName: "Demo User",
        role: "ADMIN",
        isDemo: true,
      },
    });
    const brandRes = await saveBrand(
      new NextRequest("http://localhost:3000/api/settings/brands", {
        method: "POST",
        body: JSON.stringify({
          brandName: "Wakefit",
          tone: "polite_professional",
          supportedLanguages: ["en"],
          allowedActions: ["reattempt"],
        }),
      })
    );
    expect(brandRes.status).toBe(403);

    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({
      user: {
        id: "demo-1",
        email: "demo@dellivery.in",
        fullName: "Demo User",
        role: "OPERATIONS_MANAGER",
        isDemo: true,
      },
    });
    const syncRes = await triggerTmsSync(
      new NextRequest("http://localhost:3000/api/tms/sync", { method: "POST", body: "{}" })
    );
    expect(syncRes.status).toBe(403);
  });

  it("blocks /api/auth/demo when ENABLE_DEMO_LOGIN is not enabled", async () => {
    process.env.ENABLE_DEMO_LOGIN = "false";
    const res = await demoLogin();
    expect(res.status).toBe(403);
  });

  it("validates and persists public demo requests from landing page", async () => {
    const createSpy = vi
      .spyOn(prisma.demoRequest, "create")
      .mockResolvedValueOnce({ id: "req_123", createdAt: new Date() } as never);

    const res = await submitDemoRequest(
      new NextRequest("http://localhost:3000/api/demo-requests", {
        method: "POST",
        body: JSON.stringify({
          name: "Ritu Malhotra",
          email: "ritu@brand.in",
          company: "Example D2C",
        }),
      })
    );
    expect(res.status).toBe(201);
    expect(createSpy).toHaveBeenCalledTimes(1);

    const badRes = await submitDemoRequest(
      new NextRequest("http://localhost:3000/api/demo-requests", {
        method: "POST",
        body: JSON.stringify({ name: "A", email: "not-an-email" }),
      })
    );
    expect(badRes.status).toBe(400);
  });

  it("strictly isolates demo users from real DB records and logs", async () => {
    const demoUser = {
      id: "demo-1",
      email: "demo@dellivery.in",
      fullName: "Demo Presenter",
      role: "OPERATIONS_MANAGER" as const,
      isDemo: true,
    };

    // 1. Dashboard scopes queries to isDemo: true and hides real counts & ingestion runs
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({ user: demoUser });
    const findManySpy = vi.spyOn(prisma.shipment, "findMany").mockResolvedValue([] as never);
    const ingestionSpy = vi.spyOn(prisma.ingestionRun, "findFirst");
    vi.spyOn(prisma.shipment, "count").mockResolvedValueOnce(200);
    const dashRes = await getDashboard(new NextRequest("http://localhost:3000/api/dashboard?source=real"));
    expect(dashRes.status).toBe(200);
    const dashJson = await dashRes.json();
    expect(dashJson.counts.realShipments).toBe(0);
    expect(dashJson.ingestion.lastStatus).toBe("demo_isolated");
    expect(ingestionSpy).not.toHaveBeenCalled();
    expect(findManySpy.mock.calls[0]?.[0]?.where).toMatchObject({ isDemo: true });
    expect(findManySpy.mock.calls[1]?.[0]?.where).toMatchObject({ isDemo: true });
    expect(findManySpy.mock.calls[2]?.[0]?.where).toMatchObject({ isDemo: true });

    // 2. Demo stats endpoint masks real shipment count to 0
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({ user: demoUser });
    vi.spyOn(prisma.shipment, "count").mockResolvedValueOnce(200).mockResolvedValueOnce(42);
    const statsRes = await getDemoStats();
    const statsJson = await statsRes.json();
    expect(statsJson).toEqual({ demoShipments: 200, realShipments: 0 });

    // 3. Direct lookup of a real shipment returns 404 for demo users
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({ user: demoUser });
    vi.spyOn(prisma.shipment, "findUnique").mockResolvedValueOnce({
      id: "real-1",
      awb: "DLVREAL999",
      isDemo: false,
      ndrEvents: [],
      timeline: [],
      actions: [],
      conversations: [],
    } as never);
    const detailRes = await getShipmentDetail(
      new NextRequest("http://localhost:3000/api/shipments/DLVREAL999"),
      { params: Promise.resolve({ awb: "DLVREAL999" }) }
    );
    expect(detailRes.status).toBe(404);

    // 4. Demo users cannot view TMS ingestion logs
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({ user: demoUser });
    const tmsGetRes = await getTmsSync();
    expect(tmsGetRes.status).toBe(403);

    // 5. Demo users cannot start non-mock or persisted simulations
    vi.spyOn(sessionMod, "requireApiAuth").mockResolvedValueOnce({ user: demoUser });
    const simRes = await runSimulation(
      new NextRequest("http://localhost:3000/api/testing/simulations", {
        method: "POST",
        body: JSON.stringify({ action: "start", count: 10, mode: "staging", persist: true }),
      })
    );
    expect(simRes.status).toBe(403);
  });
});
