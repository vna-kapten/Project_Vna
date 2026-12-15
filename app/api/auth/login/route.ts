import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getClientIp, hashSessionToken, sessionCookieName, signSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export async function GET() {
  try {
    const now = new Date();
    const activeUsers = await prisma.session.count({
      where: {
        isActive: true,
        expiresAt: { gt: now },
        lastSeen: { gte: new Date(now.getTime() - 60_000) }
      }
    });
    return NextResponse.json({ activeUsers, maxUsers: 5 });
  } catch {
    return NextResponse.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request harus berupa JSON yang valid." }, { status: 400 });
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
  const ipAddress = getClientIp(request);
  const email = parsed.data.email.toLowerCase();

  try {
    const windowStart = new Date(Date.now() - 15 * 60 * 1000);
    const failures = await prisma.activityLog.count({
      where: { action: "login_failed", ipAddress, createdAt: { gte: windowStart } }
    });
    if (failures >= 5) {
      return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi 15 menit kemudian." }, { status: 429 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      await prisma.activityLog.create({
        data: { action: "login_failed", ipAddress, detail: { email } }
      });
      return NextResponse.json({ error: "Email atau password salah" }, { status: 401 });
    }

    const now = new Date();
    const sessionId = randomUUID();
    const token = signSession({ sub: user.id, sid: sessionId });
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    await prisma.$transaction(async (transaction) => {
      await transaction.session.updateMany({
        where: {
          isActive: true,
          OR: [
            { expiresAt: { lte: now } },
            { lastSeen: { lt: new Date(now.getTime() - 60_000) } }
          ]
        },
        data: { isActive: false }
      });
      const activeCount = await transaction.session.count({
        where: { isActive: true, expiresAt: { gt: now } }
      });
      if (activeCount >= 5) throw new Error("ACTIVE_USER_SLOTS_FULL");

      await transaction.session.create({
        data: {
          id: sessionId,
          userId: user.id,
          tokenHash,
          ipAddress,
          device: request.headers.get("sec-ch-ua-platform"),
          userAgent: request.headers.get("user-agent"),
          expiresAt
        }
      });
      await transaction.activityLog.create({
        data: { userId: user.id, action: "login_success", ipAddress }
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    const response = NextResponse.json({ ok: true, role: user.role, name: user.name });
    response.cookies.set(sessionCookieName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7200,
      path: "/"
    });
    return response;
  } catch (error) {
    if (error instanceof Error && error.message === "ACTIVE_USER_SLOTS_FULL") {
      return NextResponse.json({ error: "Semua 5 slot pengguna sedang terpakai." }, { status: 409 });
    }
    console.error("Login service failed.", error);
    return NextResponse.json({ error: "Layanan login belum siap. Periksa konfigurasi database dan NEXTAUTH_SECRET." }, { status: 503 });
  }
}
