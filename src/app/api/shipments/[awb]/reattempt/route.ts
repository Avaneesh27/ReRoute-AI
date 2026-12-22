import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { TmsClient } from "@/lib/tms/client";

export const runtime = "nodejs";

function authorized(request: NextRequest) {
  const secret = process.env.INTERNAL_API_SECRET;
  return Boolean(secret && request.headers.get("authorization") === `Bearer ${secret}`);
}
const schema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slot: z.enum(["morning", "afternoon", "evening"]), note: z.string().max(500).optional() });

function isValidWindow(date: string) {
  const requested = new Date(`${date}T12:00:00+05:30`);
  const now = new Date();
  const todayIst = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const start = new Date(todayIst.getFullYear(), todayIst.getMonth(), todayIst.getDate());
  const end = new Date(start); end.setDate(end.getDate() + 3);
  const day = requested.getDay();
  return requested >= start && requested <= end && day !== 0;
}

export async function POST(request: NextRequest, context: { params: Promise<{ awb: string }> }) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { awb } = await context.params;
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  if (!isValidWindow(parsed.data.date)) return NextResponse.json({ error: "Choose a date from today through three days ahead; Sundays are unavailable." }, { status: 422 });

  const shipment = await prisma.shipment.findUnique({ where: { awb } });
  if (!shipment) return NextResponse.json({ error: "Shipment not found. Sync NDR events first." }, { status: 404 });
  const payload = parsed.data;
  const idempotencyKey = `reattempt:${awb}:${payload.date}:${payload.slot}`;
  const prior = await prisma.recoveryAction.findUnique({ where: { idempotencyKey } });
  if (prior?.status === "succeeded") return NextResponse.json({ status: "succeeded", replayed: true, result: prior.response });

  const action = await prisma.recoveryAction.upsert({
    where: { idempotencyKey },
    create: { shipmentId: shipment.id, actionType: "reattempt", idempotencyKey, payload },
    update: {},
  });
  try {
    const result = await new TmsClient().scheduleReattempt(awb, payload);
    await prisma.$transaction([
      prisma.recoveryAction.update({ where: { id: action.id }, data: { status: "succeeded", response: result as object } }),
      prisma.shipment.update({ where: { id: shipment.id }, data: { status: "reattempt_scheduled" } }),
      prisma.shipmentTimeline.create({ data: { shipmentId: shipment.id, eventType: "reattempt_scheduled", actor: "ops_or_agent", metadata: payload } }),
    ]);
    return NextResponse.json({ status: "succeeded", result });
  } catch (error) {
    await prisma.recoveryAction.update({ where: { id: action.id }, data: { status: "unknown_or_failed" } });
    return NextResponse.json({ error: "TMS write failed or outcome is uncertain. Retry only with the same idempotency key.", detail: error instanceof Error ? error.message : "Unknown error" }, { status: 502 });
  }
}
