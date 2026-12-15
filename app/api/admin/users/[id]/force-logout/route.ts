import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

type RouteContext = { params: { id: string } };

export async function POST(request: NextRequest, { params }: RouteContext) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  if (authenticated.user.role !== "admin") return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });

  const target = await prisma.user.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  await prisma.$transaction([
    prisma.session.updateMany({ where: { userId: target.id, isActive: true }, data: { isActive: false } }),
    prisma.activityLog.create({
      data: { userId: authenticated.user.id, action: "admin_user_force_logout", detail: { targetUserId: target.id } }
    })
  ]);
  return NextResponse.json({ ok: true });
}
