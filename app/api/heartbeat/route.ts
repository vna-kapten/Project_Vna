import { getAuthenticatedUser } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Sesi login tidak valid atau kedaluwarsa." }, { status: 401 });

  await prisma.session.update({
    where: { id: authenticated.session.id },
    data: { lastSeen: new Date() }
  });
  return NextResponse.json({ ok: true, intervalSeconds: 15, timeoutSeconds: 60, expiresInSeconds: 7200 });
}
