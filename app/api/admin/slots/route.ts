import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  if (authenticated.user.role !== "admin") return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });

  const now = new Date();
  const [users, activeSessions] = await Promise.all([
    prisma.user.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        sessions: {
          where: { isActive: true, expiresAt: { gt: now }, lastSeen: { gte: new Date(now.getTime() - 60_000) } },
          select: { id: true, device: true, lastSeen: true }
        },
        photoSessions: {
          where: { status: "active" },
          orderBy: { startedAt: "desc" },
          take: 1,
          select: { id: true, slotCount: true }
        }
      }
    }),
    prisma.session.count({
      where: { isActive: true, expiresAt: { gt: now }, lastSeen: { gte: new Date(now.getTime() - 60_000) } }
    })
  ]);
  return NextResponse.json({
    users: users.map((user) => ({
      ...user,
      active: user.sessions.length > 0,
      activeSessionCount: user.sessions.length,
      slots: user.photoSessions[0]?.slotCount ?? 0
    })),
    activeUsers: activeSessions,
    maxUsers: 5
  });
}

export async function DELETE(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  if (authenticated.user.role !== "admin") return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("userId" in body) || typeof body.userId !== "string") {
    return NextResponse.json({ error: "userId wajib diisi." }, { status: 400 });
  }
  const target = await prisma.user.findUnique({ where: { id: body.userId }, select: { id: true } });
  if (!target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });

  await prisma.$transaction([
    prisma.photoSession.updateMany({
      where: { userId: target.id, status: "active" },
      data: { status: "ended", endedAt: new Date(), slotCount: 0 }
    }),
    prisma.activityLog.create({
      data: { userId: authenticated.user.id, action: "admin_reset_slots", detail: { targetUserId: target.id } }
    })
  ]);
  return NextResponse.json({ ok: true });
}
