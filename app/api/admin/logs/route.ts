import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  if (authenticated.user.role !== "admin") return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 403 });

  const logs = await prisma.activityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { name: true, email: true } } }
  });
  return NextResponse.json({
    logs: logs.map((log) => ({ ...log, id: log.id.toString() }))
  });
}
