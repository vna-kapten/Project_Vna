import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, sessionCookieName } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  let sessionCleanupPending = false;
  try {
    const authenticated = await getAuthenticatedUser(request);
    if (authenticated) {
      await prisma.session.update({
        where: { id: authenticated.session.id },
        data: { isActive: false }
      });
    }
  } catch (error) {
    console.error("Could not revoke login session during logout.", error);
    sessionCleanupPending = true;
  }

  const response = NextResponse.json({ ok: true, sessionCleanupPending });
  response.cookies.set(sessionCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/"
  });
  return response;
}
