import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createUserSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  if (authenticated.user.role !== "admin") return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true }
  });
  return NextResponse.json({ users });
}

export async function POST(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  if (authenticated.user.role !== "admin") return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Data pengguna tidak valid. Password minimal 12 karakter." }, { status: 400 });
  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return NextResponse.json({ error: "Email sudah digunakan." }, { status: 409 });

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      role: parsed.data.role,
      passwordHash: await bcrypt.hash(parsed.data.password, 12)
    },
    select: { id: true, name: true, email: true, role: true, isActive: true }
  });
  await prisma.activityLog.create({
    data: { userId: authenticated.user.id, action: "admin_user_created", detail: { targetUserId: user.id, role: user.role } }
  });
  return NextResponse.json({ user }, { status: 201 });
}
