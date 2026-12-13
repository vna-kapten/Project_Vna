import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ ok: true, intervalSeconds: 15, timeoutSeconds: 60, expiresInSeconds: 7200 });
}
