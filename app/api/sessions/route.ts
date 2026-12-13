import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setupSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const result = setupSchema.safeParse(await request.json());
  if (!result.success) return NextResponse.json({ error: "Konfigurasi tidak valid" }, { status: 400 });
  return NextResponse.json({ ok: true, session: result.data });
}
