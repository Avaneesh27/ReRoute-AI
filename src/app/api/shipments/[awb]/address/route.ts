import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { TmsClient } from "@/lib/tms/client";
import { encryptPii } from "@/lib/pii";

export const runtime = "nodejs";

function authorized(request: NextRequest) {
  const secret = process.env.INTERNAL_API_SECRET;
  return Boolean(secret && request.headers.get("authorization") === `Bearer ${secret}`);
}
const schema = z.object({ line1: z.string().min(5).max(250), landmark: z.string().min(2).max(150), city: z.string().min(2).max(100), pincode: z.string().regex(/^\d{6}$/) });

export async function POST(request: NextRequest, context: { params: Promise<{ awb: string }> }) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { awb } = await context.params;
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const shipment = await prisma.shipment.findUnique({ where: { awb } });
  if (!shipment) return NextResponse.json({ error: "Shipment not found. Sync NDR events first." }, { status: 404 });
  const tms = new TmsClient();
  const serviceability = await tms.getPincode(parsed.data.pincode);
  const serviceable = serviceability.serviceable ?? serviceability.is_serviceable ?? serviceability.deliverable;
  if (typeof serviceable !== "boolean") return NextResponse.json({ error: "Could not verify pincode serviceability; address was not changed." }, { status: 502 });
  if (!serviceable) return NextResponse.json({ error: "This pincode is not serviceable." }, { status: 422 });

  const idempotencyKey = createHash("sha256").update(`${awb}:address:${JSON.stringify(parsed.data)}`).digest("hex");
  const prior = await prisma.recoveryAction.findUnique({ where: { idempotencyKey } });
  if (prior?.status === "succeeded") return NextResponse.json({ status: "succeeded", replayed: true, result: prior.response });
  const action = await prisma.recoveryAction.upsert({ where: { idempotencyKey }, create: { shipmentId: shipment.id, actionType: "address_update", idempotencyKey, payload: { line1: "[ENCRYPTED]", landmark: "[ENCRYPTED]", city: parsed.data.city, pincode: "[ENCRYPTED]" } }, update: {} });
  try {
    const result = await tms.updateAddress(awb, parsed.data);
    await prisma.$transaction([
      prisma.recoveryAction.update({ where: { id: action.id }, data: { status: "succeeded", response: result as object } }),
      prisma.shipment.update({ where: { id: shipment.id }, data: { addressLine1Encrypted: encryptPii(parsed.data.line1), pincodeEncrypted: encryptPii(parsed.data.pincode), city: parsed.data.city, status: "address_updated" } }),
      prisma.shipmentTimeline.create({ data: { shipmentId: shipment.id, eventType: "address_updated", actor: "ops_or_agent", metadata: { addressUpdated: true, pincodeValidated: true, city: parsed.data.city } } }),
    ]);
    return NextResponse.json({ status: "succeeded", result });
  } catch (error) {
    await prisma.recoveryAction.update({ where: { id: action.id }, data: { status: "unknown_or_failed" } });
    return NextResponse.json({ error: "TMS write failed or outcome is uncertain.", detail: error instanceof Error ? error.message : "Unknown error" }, { status: 502 });
  }
}
