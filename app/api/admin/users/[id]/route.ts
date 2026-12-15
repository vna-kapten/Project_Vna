import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const updateSchema = z.object({
  role: z.enum(["admin", "fotografer"]).optional(),
  isActive: z.boolean().optional()
}).refine((value) => value.role !== undefined || value.isActive !== undefined);

type RouteContext = { params: { id: string } };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  if (authenticated.user.role !== "admin") return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Perubahan pengguna tidak valid." }, { status: 400 });

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  const removesAdmin = target.role === "admin" &&
    (parsed.data.role === "fotografer" || parsed.data.isActive === false);
  if (removesAdmin) {
    const activeAdmins = await prisma.user.count({ where: { role: "admin", isActive: true } });
    if (activeAdmins <= 1) return NextResponse.json({ error: "Sistem harus memiliki minimal satu admin aktif." }, { status: 409 });
  }

  const user = await prisma.user.update({
    where: { id: target.id },
    data: parsed.data,
    select: { id: true, name: true, email: true, role: true, isActive: true }
  });
  if (parsed.data.isActive === false) {
    await prisma.session.updateMany({ where: { userId: target.id, isActive: true }, data: { isActive: false } });
  }
  await prisma.activityLog.create({
    data: { userId: authenticated.user.id, action: "admin_user_updated", detail: { targetUserId: target.id, changes: parsed.data } }
  });
  return NextResponse.json({ user });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  if (authenticated.user.role !== "admin") return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });
  if (authenticated.user.id === params.id) return NextResponse.json({ error: "Admin tidak dapat menonaktifkan akunnya sendiri." }, { status: 409 });

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  if (target.role === "admin" && target.isActive) {
    const activeAdmins = await prisma.user.count({ where: { role: "admin", isActive: true } });
    if (activeAdmins <= 1) return NextResponse.json({ error: "Sistem harus memiliki minimal satu admin aktif." }, { status: 409 });
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: target.id }, data: { isActive: false } }),
    prisma.session.updateMany({ where: { userId: target.id, isActive: true }, data: { isActive: false } }),
    prisma.activityLog.create({
      data: { userId: authenticated.user.id, action: "admin_user_deactivated", detail: { targetUserId: target.id } }
    })
  ]);
  return NextResponse.json({ ok: true });
}
