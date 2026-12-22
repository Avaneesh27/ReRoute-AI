import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { encryptPii } from "@/lib/pii";
import { TmsClient } from "@/lib/tms/client";
import type { DeliverySlot } from "@/lib/tms/types";

export class RecoveryService {
  private readonly tms: TmsClient;

  constructor(apiKey?: string) {
    this.tms = new TmsClient(process.env.TMS_BASE_URL, apiKey ?? process.env.TMS_API_KEY);
  }

  async checkPincodeServiceability(pincode: string): Promise<{ serviceable: boolean; city?: string; state?: string }> {
    const res = await this.tms.getPincode(pincode);
    const serviceable = res.serviceable ?? res.is_serviceable ?? res.deliverable;
    if (typeof serviceable !== "boolean") {
      throw new Error("Could not verify pincode serviceability from TMS.");
    }
    await prisma.pincodeCheck.create({
      data: {
        pincode,
        serviceable,
        city: res.city ?? null,
        state: res.state ?? null,
        rawResponse: res as object,
      },
    });
    return { serviceable, city: res.city, state: res.state };
  }

  async executeReattempt(
    shipmentId: string,
    awb: string,
    input: { date: string; slot: DeliverySlot; note?: string },
    actor = "ai_agent"
  ) {
    const idempotencyKey = `reattempt:${awb}:${input.date}:${input.slot}`;
    const prior = await prisma.recoveryAction.findUnique({ where: { idempotencyKey } });
    if (prior?.status === "succeeded") {
      return { status: "succeeded" as const, replayed: true, result: prior.response };
    }

    const action = await prisma.recoveryAction.upsert({
      where: { idempotencyKey },
      create: { shipmentId, actionType: "reattempt", idempotencyKey, payload: input },
      update: { attempts: { increment: 1 } },
    });

    try {
      const result = await this.tms.scheduleReattempt(awb, input);
      await prisma.$transaction([
        prisma.recoveryAction.update({
          where: { id: action.id },
          data: { status: "succeeded", response: (result ?? { ok: true }) as object },
        }),
        prisma.shipment.update({
          where: { id: shipmentId },
          data: { status: "reattempt_scheduled" },
        }),
        prisma.shipmentTimeline.create({
          data: { shipmentId, eventType: "reattempt_scheduled", actor, metadata: input },
        }),
      ]);
      return { status: "succeeded" as const, replayed: false, result };
    } catch (error) {
      await prisma.recoveryAction.update({
        where: { id: action.id },
        data: { status: "unknown_or_failed" },
      });
      throw error;
    }
  }

  async executeAddressUpdate(
    shipmentId: string,
    awb: string,
    input: { line1: string; landmark: string; city: string; pincode: string },
    actor = "ai_agent"
  ) {
    const idempotencyKey = createHash("sha256")
      .update(`${awb}:address:${JSON.stringify(input)}`)
      .digest("hex");
    const prior = await prisma.recoveryAction.findUnique({ where: { idempotencyKey } });
    if (prior?.status === "succeeded") {
      return { status: "succeeded" as const, replayed: true, result: prior.response };
    }

    const action = await prisma.recoveryAction.upsert({
      where: { idempotencyKey },
      create: {
        shipmentId,
        actionType: "address_update",
        idempotencyKey,
        payload: { line1: "[ENCRYPTED]", landmark: "[ENCRYPTED]", city: input.city, pincode: "[ENCRYPTED]" },
      },
      update: { attempts: { increment: 1 } },
    });

    try {
      const result = await this.tms.updateAddress(awb, input);
      await prisma.$transaction([
        prisma.recoveryAction.update({
          where: { id: action.id },
          data: { status: "succeeded", response: (result ?? { ok: true }) as object },
        }),
        prisma.shipment.update({
          where: { id: shipmentId },
          data: {
            addressLine1Encrypted: encryptPii(input.line1),
            landmarkEncrypted: encryptPii(input.landmark),
            pincodeEncrypted: encryptPii(input.pincode),
            city: input.city,
            status: "address_updated",
          },
        }),
        prisma.shipmentTimeline.create({
          data: {
            shipmentId,
            eventType: "address_updated",
            actor,
            metadata: { addressUpdated: true, pincodeValidated: true, city: input.city },
          },
        }),
      ]);
      return { status: "succeeded" as const, replayed: false, result };
    } catch (error) {
      await prisma.recoveryAction.update({
        where: { id: action.id },
        data: { status: "unknown_or_failed" },
      });
      throw error;
    }
  }

  async executeSwitchPrepaid(shipmentId: string, awb: string, actor = "ai_agent") {
    const idempotencyKey = `prepaid:${awb}`;
    const prior = await prisma.recoveryAction.findUnique({ where: { idempotencyKey } });
    if (prior?.status === "succeeded") {
      return { status: "succeeded" as const, replayed: true, result: prior.response };
    }

    const action = await prisma.recoveryAction.upsert({
      where: { idempotencyKey },
      create: { shipmentId, actionType: "prepaid", idempotencyKey, payload: { mode: "prepaid" } },
      update: { attempts: { increment: 1 } },
    });

    try {
      const result = await this.tms.switchToPrepaid(awb);
      await prisma.$transaction([
        prisma.recoveryAction.update({
          where: { id: action.id },
          data: { status: "succeeded", response: (result ?? { ok: true }) as object },
        }),
        prisma.shipment.update({
          where: { id: shipmentId },
          data: { status: "prepaid", paymentMode: "PREPAID" },
        }),
        prisma.shipmentTimeline.create({
          data: { shipmentId, eventType: "switched_to_prepaid", actor, metadata: { mode: "prepaid" } },
        }),
      ]);
      return { status: "succeeded" as const, replayed: false, result };
    } catch (error) {
      await prisma.recoveryAction.update({
        where: { id: action.id },
        data: { status: "unknown_or_failed" },
      });
      throw error;
    }
  }

  async executeConfirmRto(shipmentId: string, awb: string, reason: string, actor = "ai_agent") {
    const idempotencyKey = `rto:${awb}`;
    const prior = await prisma.recoveryAction.findUnique({ where: { idempotencyKey } });
    if (prior?.status === "succeeded") {
      return { status: "succeeded" as const, replayed: true, result: prior.response };
    }

    const action = await prisma.recoveryAction.upsert({
      where: { idempotencyKey },
      create: { shipmentId, actionType: "rto", idempotencyKey, payload: { reason } },
      update: { attempts: { increment: 1 } },
    });

    try {
      const result = await this.tms.confirmRto(awb, reason);
      await prisma.$transaction([
        prisma.recoveryAction.update({
          where: { id: action.id },
          data: { status: "succeeded", response: (result ?? { ok: true }) as object },
        }),
        prisma.shipment.update({
          where: { id: shipmentId },
          data: { status: "rto_confirmed" },
        }),
        prisma.shipmentTimeline.create({
          data: { shipmentId, eventType: "rto_confirmed", actor, metadata: { reason } },
        }),
      ]);
      return { status: "succeeded" as const, replayed: false, result };
    } catch (error) {
      await prisma.recoveryAction.update({
        where: { id: action.id },
        data: { status: "unknown_or_failed" },
      });
      throw error;
    }
  }

  async executeOptOut(shipmentId: string, awb: string, phoneHash?: string | null, actor = "ai_agent") {
    const idempotencyKey = `opt_out:${awb}`;
    const prior = await prisma.recoveryAction.findUnique({ where: { idempotencyKey } });
    if (prior?.status === "succeeded") {
      return { status: "succeeded" as const, replayed: true, result: prior.response };
    }

    const action = await prisma.recoveryAction.upsert({
      where: { idempotencyKey },
      create: { shipmentId, actionType: "opt_out", idempotencyKey, payload: {} },
      update: { attempts: { increment: 1 } },
    });

    try {
      const result = await this.tms.optOut(awb);
      await prisma.$transaction([
        prisma.recoveryAction.update({
          where: { id: action.id },
          data: { status: "succeeded", response: (result ?? { ok: true }) as object },
        }),
        prisma.shipment.update({
          where: { id: shipmentId },
          data: { status: "opted_out" },
        }),
        prisma.shipmentTimeline.create({
          data: { shipmentId, eventType: "customer_opted_out", actor, metadata: {} },
        }),
      ]);
      if (phoneHash) {
        await prisma.customerPreference.upsert({
          where: { phoneHash },
          create: { phoneHash, optedOut: true, optedOutAt: new Date() },
          update: { optedOut: true, optedOutAt: new Date() },
        });
      }
      return { status: "succeeded" as const, replayed: false, result };
    } catch (error) {
      await prisma.recoveryAction.update({
        where: { id: action.id },
        data: { status: "unknown_or_failed" },
      });
      throw error;
    }
  }
}
