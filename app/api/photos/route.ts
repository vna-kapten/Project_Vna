import { NextRequest, NextResponse } from "next/server";
import { buildPhotoName, formatCaptureTimestamp } from "@/lib/timestamp";
import { uploadPhoto } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const slot = Math.min(Math.max(Number(body.slotNumber || 1), 1), 6);
  const timestamp = formatCaptureTimestamp();
  const fileName = buildPhotoName(body.userId || "anonymous", slot);
  const stored = await uploadPhoto(body.dataUrl || "", fileName);
  return NextResponse.json({
    ok: true,
    photo: { ...stored, timestamp: timestamp.display, capturedAt: timestamp.iso, timezone: timestamp.timezone, isOriginal: true, ratio: body.ratio, slotNumber: slot }
  });
}
