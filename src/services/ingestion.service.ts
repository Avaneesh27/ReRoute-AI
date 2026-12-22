import { prisma } from "@/lib/prisma";
import { encryptPii, hashPhone, maskPhone } from "@/lib/pii";
import { TmsClient } from "@/lib/tms/client";
import type { TmsNdr } from "@/lib/tms/types";

function extractNdrItems(page: Record<string, unknown>): TmsNdr[] {
  const rows = page.data ?? page.items ?? page.ndrs;
  if (!Array.isArray(rows)) {
    throw new Error("Unexpected TMS NDR response: expected data/items/ndrs array.");
  }
  return rows as TmsNdr[];
}

export function redactNdrPayload(event: TmsNdr) {
  return {
    ...event,
    customer: { preferred_language: event.customer?.preferred_language ?? null },
    address: { city: event.address?.city ?? null },
  };
}

export async function upsertNdrEvent(event: TmsNdr): Promise<{ isNew: boolean; shipmentId: string }> {
  const phoneHash = hashPhone(event.customer?.phone);
  const redacted = redactNdrPayload(event) as object;

  const shipment = await prisma.shipment.upsert({
    where: { awb: event.awb },
    create: {
      awb: event.awb,
      brand: event.brand ?? "Unknown",
      reasonCode: event.reason_code,
      courierRemark: event.courier_remark ?? null,
      attemptNo: event.attempt_no ?? null,
      attemptedAt: event.attempted_at ? new Date(event.attempted_at) : null,
      paymentMode: event.payment_mode ?? null,
      codAmount: event.cod_amount ?? undefined,
      customerNameEncrypted: encryptPii(event.customer?.name),
      customerNameMasked: event.customer?.name ? `${event.customer.name.slice(0, 2)}***` : "Customer",
      phoneEncrypted: encryptPii(event.customer?.phone),
      phoneMasked: maskPhone(event.customer?.phone),
      phoneHash,
      preferredLang: event.customer?.preferred_language ?? null,
      addressLine1Encrypted: encryptPii(event.address?.line1),
      landmarkEncrypted: encryptPii(event.address?.landmark),
      city: event.address?.city ?? null,
      state: event.address?.state ?? null,
      pincodeEncrypted: encryptPii(event.address?.pincode),
      pincodeMasked: event.address?.pincode ? `${event.address.pincode.slice(0, 2)}****` : null,
      isDemo: false,
      rawNdr: redacted,
    },
    update: {
      reasonCode: event.reason_code,
      courierRemark: event.courier_remark ?? null,
      attemptNo: event.attempt_no ?? undefined,
      attemptedAt: event.attempted_at ? new Date(event.attempted_at) : undefined,
      rawNdr: redacted,
    },
  });

  const existingEvent = await prisma.ndrEvent.findUnique({
    where: { ndrId: event.ndr_id },
    select: { id: true },
  });

  await prisma.ndrEvent.upsert({
    where: { ndrId: event.ndr_id },
    create: {
      ndrId: event.ndr_id,
      shipmentId: shipment.id,
      reasonCode: event.reason_code,
      attemptedAt: event.attempted_at ? new Date(event.attempted_at) : null,
      raw: redacted,
    },
    update: {
      reasonCode: event.reason_code,
      raw: redacted,
    },
  });

  if (!existingEvent) {
    await prisma.shipmentTimeline.create({
      data: {
        shipmentId: shipment.id,
        eventType: "ndr_received",
        actor: "tms_sync",
        metadata: { ndrId: event.ndr_id, reasonCode: event.reason_code },
      },
    });
  }

  return { isNew: !existingEvent, shipmentId: shipment.id };
}

export async function runNdrIngestion(options: { startPage?: number; maxPages?: number; apiKey?: string }) {
  const startPage = Math.max(1, options.startPage ?? 1);
  const maxPages = Math.min(10, Math.max(1, options.maxPages ?? 5));
  const tms = new TmsClient(process.env.TMS_BASE_URL, options.apiKey ?? process.env.TMS_API_KEY);

  const run = await prisma.ingestionRun.create({
    data: { status: "running" },
  });

  let pageNo = startPage;
  let pagesRead = 0;
  let totalRetrieved = 0;
  let newEvents = 0;
  let duplicateEvents = 0;
  let failedEvents = 0;
  let nextPage: number | null = null;

  try {
    while (pagesRead < maxPages) {
      const page = await tms.getNdrPage(pageNo, 50, "open");
      const events = extractNdrItems(page as Record<string, unknown>);

      for (const event of events) {
        totalRetrieved++;
        if (!event.ndr_id || !event.awb || !event.reason_code) {
          failedEvents++;
          continue;
        }
        try {
          const { isNew } = await upsertNdrEvent(event);
          if (isNew) newEvents++;
          else duplicateEvents++;
        } catch {
          failedEvents++;
        }
      }

      pagesRead++;
      nextPage = page.next_page ?? null;
      if (nextPage === null || events.length === 0) break;
      pageNo = nextPage;
    }

    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        status: "succeeded",
        pagesRead,
        totalRetrieved,
        newEvents,
        duplicateEvents,
        failedEvents,
        nextPage,
        completedAt: new Date(),
      },
    });

    return {
      runId: run.id,
      pagesRead,
      received: totalRetrieved,
      newEvents,
      duplicateEvents,
      failedEvents,
      insertedOrUpdated: newEvents + duplicateEvents,
      nextPage,
      hasMore: nextPage !== null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        status: "failed",
        pagesRead,
        totalRetrieved,
        newEvents,
        duplicateEvents,
        failedEvents,
        nextPage,
        errorMessage: message,
        completedAt: new Date(),
      },
    });
    throw error;
  }
}
