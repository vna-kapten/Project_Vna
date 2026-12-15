import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteStoredPhoto } from "@/lib/storage";
import { z } from "zod";

type RouteContext = { params: { id: string } };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = z.object({ favorite: z.boolean() }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Status favorit tidak valid." }, { status: 400 });

  const photo = await prisma.photo.findUnique({ where: { id: params.id }, select: { id: true, userId: true } });
  if (!photo) return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  if (authenticated.user.role !== "admin" && photo.userId !== authenticated.user.id) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }
  const updated = await prisma.photo.update({
    where: { id: photo.id },
    data: { isFavorite: parsed.data.favorite },
    select: { id: true, isFavorite: true }
  });
  return NextResponse.json({ photo: updated });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const authenticated = await getAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });

  const photo = await prisma.photo.findUnique({ where: { id: params.id } });
  if (!photo) return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  if (authenticated.user.role !== "admin" && photo.userId !== authenticated.user.id) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const metadata = photo.metadata;
  const storagePath = metadata && typeof metadata === "object" && !Array.isArray(metadata) && "storagePath" in metadata
    ? metadata.storagePath
    : null;
  if (typeof storagePath !== "string" || !storagePath) {
    return NextResponse.json({ error: "Path file foto tidak tersedia." }, { status: 503 });
  }

  try {
    await deleteStoredPhoto(storagePath);
  } catch (error) {
    console.error("Could not remove photo from storage.", error);
    return NextResponse.json({ error: "Foto gagal dihapus dari storage." }, { status: 503 });
  }

  await prisma.$transaction([
    prisma.photo.delete({ where: { id: photo.id } }),
    prisma.photoSession.updateMany({
      where: { id: photo.sessionId, slotCount: { gt: 0 } },
      data: { slotCount: { decrement: 1 } }
    }),
    prisma.activityLog.create({
      data: {
        userId: authenticated.user.id,
        action: "photo_deleted",
        detail: { photoId: photo.id, ownerId: photo.userId }
      }
    })
  ]);
  return NextResponse.json({ ok: true });
}
