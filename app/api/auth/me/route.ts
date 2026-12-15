import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });

  const sessions = await prisma.session.findMany({
    where: { userId: authenticated.user.id, isActive: true, expiresAt: { gt: new Date() } },
    orderBy: { lastSeen: "desc" },
    select: { id: true, device: true, ipAddress: true, userAgent: true, lastSeen: true, expiresAt: true, createdAt: true }
  });
  return NextResponse.json({ user: authenticated.user, sessions, currentSessionId: authenticated.session.id });
}
