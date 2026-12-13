import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const { message = "" } = await request.json();
  const text = message.toLowerCase();
  let reply = "Saya dapat membantu rekomendasi pencahayaan, komposisi, dan pengaturan kamera.";
  if (text.includes("paket")) reply = "Paket rekomendasi: indoor gunakan ISO 400-1600, outdoor ISO 100-400, dan rasio 4:5 untuk portret.";
  if (text.includes("astro")) reply = "Mode Astro: gunakan 2 detik timer, ISO 800-6400, tripod, dan fokus ke area bintang.";
  return NextResponse.json({ reply });
}
