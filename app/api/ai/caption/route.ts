import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { inspectPhoto } from "@/lib/ai";
import { z } from "zod";

const imageSchema = z.object({
  dataUrl: z.string()
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
    .max(15_000_000)
});

export async function POST(request: NextRequest) {
  if (!await getAuthenticatedUser(request)) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = imageSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Gambar tidak valid atau terlalu besar." }, { status: 400 });
  try {
    return NextResponse.json({ caption: await inspectPhoto(parsed.data.dataUrl, "caption") });
  } catch (error) {
    if (error instanceof Error && error.message === "OPENAI_NOT_CONFIGURED") {
      return NextResponse.json({ error: "OPENAI_API_KEY belum dikonfigurasi." }, { status: 503 });
    }
    console.error("AI caption request failed.", error);
    return NextResponse.json({ error: "Caption AI sedang tidak tersedia." }, { status: 502 });
  }
}
