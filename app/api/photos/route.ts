import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildPhotoName, formatCaptureTimestamp } from "@/lib/timestamp";
import { createPhotoSignedUrl, deleteStoredPhoto, uploadPhoto } from "@/lib/storage";
import { photoUploadSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });

  const photos = await prisma.photo.findMany({
    where: authenticated.user.role === "admin" ? undefined : { userId: authenticated.user.id },
    orderBy: { capturedAt: "desc" },
    take: 200
  });
  try {
    const result = await Promise.all(photos.map(async (photo) => ({
      ...photo,
      fileSize: photo.fileSize?.toString() ?? null,
      fileUrl: await createPhotoSignedUrl(String(photo.metadata && typeof photo.metadata === "object" && "storagePath" in photo.metadata ? photo.metadata.storagePath : ""))
    })));
    return NextResponse.json({ photos: result });
  } catch (error) {
    console.error("Could not sign photo URLs.", error);
    return NextResponse.json({ error: "Foto tersimpan, tetapi signed URL gagal dibuat." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = photoUploadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Data foto tidak valid." }, { status: 400 });

  const data = parsed.data;
  const base64 = data.dataUrl.slice("data:image/jpeg;base64,".length);
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > 20 * 1024 * 1024 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return NextResponse.json({ error: "Foto harus berupa JPEG dengan ukuran maksimal 20 MB." }, { status: 400 });
  }

  const capturedAt = data.capturedAt ? new Date(data.capturedAt) : new Date();
  const timestamp = formatCaptureTimestamp(capturedAt);
  let photoSession = data.sessionId
    ? await prisma.photoSession.findFirst({
        where: { id: data.sessionId, userId: authenticated.user.id, status: "active" }
      })
    : await prisma.photoSession.findFirst({
        where: { userId: authenticated.user.id, ratio: data.ratio, status: "active" },
        orderBy: { startedAt: "desc" }
      });

  if (data.sessionId && !photoSession) {
    return NextResponse.json({ error: "Sesi foto tidak ditemukan atau rasio sesi terkunci." }, { status: 404 });
  }
  if (!photoSession) {
    photoSession = await prisma.photoSession.create({
      data: { userId: authenticated.user.id, ratio: data.ratio }
    });
  }
  if (photoSession.ratio !== data.ratio) {
    return NextResponse.json({ error: "Rasio foto tidak sesuai dengan rasio sesi yang terkunci." }, { status: 409 });
  }

  const existing = await prisma.photo.findMany({
    where: { sessionId: photoSession.id },
    select: { slotNumber: true }
  });
  if (existing.length >= 6) return NextResponse.json({ error: "Slot sesi penuh (6/6)." }, { status: 409 });
  const usedSlots = new Set(existing.map((photo) => photo.slotNumber));
  const slotNumber = data.slotNumber ?? [1, 2, 3, 4, 5, 6].find((slot) => !usedSlots.has(slot));
  if (!slotNumber || usedSlots.has(slotNumber)) {
    return NextResponse.json({ error: "Nomor slot sudah terpakai atau tidak tersedia." }, { status: 409 });
  }

  const fileName = buildPhotoName(authenticated.user.id, slotNumber, capturedAt);
  let stored: Awaited<ReturnType<typeof uploadPhoto>>;
  try {
    stored = await uploadPhoto(bytes, authenticated.user.id, fileName);
  } catch (error) {
    console.error("Photo upload failed.", error);
    return NextResponse.json({ error: "Upload ke Supabase Storage gagal. Periksa konfigurasi bucket." }, { status: 503 });
  }

  try {
    const photo = await prisma.$transaction(async (transaction) => {
      const created = await transaction.photo.create({
        data: {
          sessionId: photoSession.id,
          userId: authenticated.user.id,
          slotNumber,
          fileUrl: stored.fileUrl,
          fileName,
          fileSize: BigInt(bytes.length),
          width: data.width,
          height: data.height,
          ratio: photoSession.ratio,
          isOriginal: true,
          filterApplied: data.filterApplied,
          iso: data.iso,
          lens: data.lens,
          mode: data.mode ?? photoSession.mode,
          capturedAt,
          timezone: timestamp.timezone,
          metadata: {
            ...data.metadata,
            capturedAt: timestamp.iso,
            timestamp: timestamp.display,
            storagePath: stored.storagePath
          }
        }
      });
      await transaction.photoSession.update({
        where: { id: photoSession.id },
        data: { slotCount: { increment: 1 } }
      });
      await transaction.activityLog.create({
        data: {
          userId: authenticated.user.id,
          action: "photo_uploaded",
          detail: { photoId: created.id, slotNumber, capturedAt: timestamp.iso }
        }
      });
      return created;
    });
    return NextResponse.json({
      ok: true,
      sessionId: photoSession.id,
      photo: { ...photo, fileSize: photo.fileSize?.toString() ?? null, fileUrl: stored.fileUrl, timestamp: timestamp.display }
    }, { status: 201 });
  } catch (error) {
    try {
      await deleteStoredPhoto(stored.storagePath);
    } catch (cleanupError) {
      console.error("Uploaded photo cleanup failed.", cleanupError);
    }
    console.error("Photo metadata save failed.", error);
    return NextResponse.json({ error: "Foto terunggah, tetapi metadata database gagal disimpan." }, { status: 503 });
  }
}
