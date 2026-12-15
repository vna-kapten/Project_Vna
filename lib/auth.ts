import { createHash } from "node:crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

const SESSION_COOKIE = "smartlens_session";
const SESSION_TIMEOUT_MS = 60_000;

function getSecret() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET belum dikonfigurasi.");
  return secret;
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function signSession(payload: object) {
  return jwt.sign(payload, getSecret(), { expiresIn: "2h" });
}

export function verifySession(token: string): JwtPayload | null {
  try {
    const payload = jwt.verify(token, getSecret());
    return typeof payload === "string" ? null : payload;
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifySession(token);
  if (!payload?.sub || typeof payload.sid !== "string") return null;

  const now = new Date();
  const session = await prisma.session.findUnique({ where: { id: payload.sid } });
  if (
    !session ||
    !session.isActive ||
    session.userId !== payload.sub ||
    session.tokenHash !== hashSessionToken(token) ||
    session.expiresAt <= now ||
    session.lastSeen.getTime() < now.getTime() - SESSION_TIMEOUT_MS
  ) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, isActive: true }
  });
  if (!user?.isActive || !["admin", "fotografer"].includes(user.role)) return null;

  return { user, session };
}

export function getClientIp(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
}

export const sessionCookieName = SESSION_COOKIE;
