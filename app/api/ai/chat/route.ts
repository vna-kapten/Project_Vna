import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { requestOpenAi } from "@/lib/ai";
import { prisma } from "@/lib/db";
import { z } from "zod";

const chatSchema = z.object({ message: z.string().trim().min(1).max(1200) });

export async function POST(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Pesan tidak valid (maksimal 1200 karakter)." }, { status: 400 });

  const since = new Date(Date.now() - 60 * 60 * 1000);
  const messageCount = await prisma.chatMessage.count({
    where: { userId: authenticated.user.id, role: "user", createdAt: { gte: since } }
  });
  if (messageCount >= 20) return NextResponse.json({ error: "Batas 20 pesan per jam tercapai." }, { status: 429 });

  const history = await prisma.chatMessage.findMany({
    where: { userId: authenticated.user.id },
    orderBy: { createdAt: "desc" },
    take: 8
  });
  const conversation = [
    { role: "system" as const, content: "Kamu asisten Smart Lens Studio. Jawab dalam Bahasa Indonesia secara ringkas tentang FAQ, paket foto, pencahayaan, komposisi, dan pengaturan kamera. Foto asli tidak boleh diubah; semua saran hanya assistif dan tidak boleh menyuruh mengubah pixel final tanpa izin." },
    ...history.reverse().map((entry) => ({
      role: entry.role === "assistant" ? "assistant" as const : "user" as const,
      content: entry.content
    })),
    { role: "user" as const, content: parsed.data.message }
  ];

  await prisma.chatMessage.create({
    data: { userId: authenticated.user.id, role: "user", content: parsed.data.message }
  });
  try {
    const reply = await requestOpenAi(conversation);
    await prisma.chatMessage.create({
      data: { userId: authenticated.user.id, role: "assistant", content: reply }
    });
    return NextResponse.json({ reply });
  } catch (error) {
    if (error instanceof Error && error.message === "OPENAI_NOT_CONFIGURED") {
      return NextResponse.json({ error: "OPENAI_API_KEY belum dikonfigurasi." }, { status: 503 });
    }
    console.error("AI chat request failed.", error);
    return NextResponse.json({ error: "Asisten AI sedang tidak tersedia." }, { status: 502 });
  }
}
