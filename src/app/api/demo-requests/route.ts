import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { safeApiError } from "@/lib/security";

export const runtime = "nodejs";

const demoRequestSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(100),
  email: z.string().trim().email("Enter a valid work email.").max(150),
  company: z.string().trim().min(2, "Company name is required.").max(120),
  phone: z.string().trim().max(30).optional(),
  monthlyOrders: z.string().trim().max(50).optional(),
  message: z.string().trim().max(1000).optional(),
});

export async function POST(request: NextRequest) {
  const parsed = demoRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request details." },
      { status: 400 }
    );
  }

  try {
    const created = await prisma.demoRequest.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        company: parsed.data.company,
        phone: parsed.data.phone || null,
        monthlyOrders: parsed.data.monthlyOrders || null,
        message: parsed.data.message || null,
      },
      select: { id: true, createdAt: true },
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (error) {
    return safeApiError("demo_request", error, "Unable to submit demo request right now.", 500);
  }
}
