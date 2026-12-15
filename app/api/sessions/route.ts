import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { setupSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });

  const userId = authenticated.user.role === "admin"
    ? request.nextUrl.searchParams.get("userId") || authenticated.user.id
    : authenticated.user.id;
  if (authenticated.user.role !== "admin" && userId !== authenticated.user.id) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }
  const sessions = await prisma.photoSession.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    include: { _count: { select: { photos: true } } }
  });
  return NextResponse.json({ sessions });
}

export async function POST(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  const result = setupSchema.safeParse(body);
  if (!result.success) return NextResponse.json({ error: "Konfigurasi tidak valid" }, { status: 400 });

  const session = await prisma.$transaction(async (transaction) => {
    await transaction.photoSession.updateMany({
      where: { userId: authenticated.user.id, status: "active" },
      data: { status: "ended", endedAt: new Date() }
    });
    return transaction.photoSession.create({
      data: {
        ...result.data,
        userId: authenticated.user.id,
        hdr: false,
        mirror: false,
        filterFair: "natural"
      }
    });
  });
  return NextResponse.json({ ok: true, session }, { status: 201 });
}
