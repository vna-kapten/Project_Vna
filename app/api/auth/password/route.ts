import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(12).max(128)
});

export async function PATCH(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = passwordSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Password baru minimal 12 karakter." }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: authenticated.user.id } });
  if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "Password saat ini salah." }, { status: 401 });
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 12) }
    }),
    prisma.session.updateMany({
      where: { userId: user.id, id: { not: authenticated.session.id }, isActive: true },
      data: { isActive: false }
    }),
    prisma.activityLog.create({
      data: { userId: user.id, action: "password_changed" }
    })
  ]);
  return NextResponse.json({ ok: true, message: "Password diperbarui. Sesi lain telah dikeluarkan." });
}
