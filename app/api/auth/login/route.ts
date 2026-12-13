import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { signSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const parsed = loginSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
  try {
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return NextResponse.json({ error: "Email atau password salah" }, { status: 401 });
    }
    const token = signSession({ sub: user.id, role: user.role });
    const response = NextResponse.json({ ok: true, role: user.role, name: user.name });
    response.cookies.set("smartlens_session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 7200, path: "/" });
    return response;
  } catch {
    return NextResponse.json({ error: "Database belum dikonfigurasi" }, { status: 503 });
  }
}
