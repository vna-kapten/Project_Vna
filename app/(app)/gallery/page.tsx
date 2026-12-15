"use client";

import BottomNav from "@/components/layout/BottomNav";
import { useCameraStore } from "@/lib/store";
import { getLocalPhotoObjectUrl } from "@/lib/photo-storage";
import { useEffect, useMemo, useState } from "react";

type CloudPhoto = {
  id: string;
  fileUrl: string;
  fileName: string;
  slotNumber: number;
  capturedAt: string;
  isFavorite: boolean;
  metadata: unknown;
};

type GalleryPhoto = {
  id: string;
  localId?: string;
  imageUrl: string;
  timestamp: string;
  slotNumber: number;
  favorite: boolean;
  serverId?: string;
};

function getTimestamp(photo: CloudPhoto) {
  if (photo.metadata && typeof photo.metadata === "object" && "timestamp" in photo.metadata && typeof photo.metadata.timestamp === "string") {
    return photo.metadata.timestamp;
  }
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    day: "2-digit", month: "long", year: "numeric",
    timeZone: "Asia/Jakarta"
  }).format(new Date(photo.capturedAt));
}

export default function GalleryPage() {
  const { slots, removeSlot, toggleFavorite } = useCameraStore();
  const [cloudPhotos, setCloudPhotos] = useState<CloudPhoto[]>([]);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [cloudError, setCloudError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [localImageUrls, setLocalImageUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/photos", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 401) return;
        if (!response.ok) throw new Error(result.error || "Galeri cloud gagal dimuat.");
        setCloudPhotos(result.photos);
      })
      .catch((cause: unknown) => setCloudError(cause instanceof Error ? cause.message : "Galeri cloud gagal dimuat."))
      .finally(() => setCloudLoaded(true));
  }, []);

  useEffect(() => {
    const missing = slots.filter((slot) => !slot.dataUrl && !localImageUrls[slot.id]);
    if (!missing.length) return;
    let cancelled = false;
    void Promise.all(missing.map(async (slot) => [slot.id, await getLocalPhotoObjectUrl(slot.id)] as const))
      .then((restored) => {
        if (cancelled) return;
        setLocalImageUrls((current) => {
          let changed = false;
          const next = { ...current };
          for (const [id, image] of restored) {
            if (image && !next[id]) {
              next[id] = image;
              changed = true;
            }
          }
          return changed ? next : current;
        });
      })
      .catch((cause: unknown) => {
        console.error("Could not restore gallery photos from this device.", cause);
        setCloudError("Foto lokal gagal dipulihkan dari penyimpanan perangkat.");
      });
    return () => { cancelled = true; };
  }, [slots, localImageUrls]);

  const photos = useMemo<GalleryPhoto[]>(() => {
    const remoteIds = new Set(cloudPhotos.map((photo) => photo.id));
    const localPhotos = slots
      .filter((slot) => !slot.serverPhotoId || !remoteIds.has(slot.serverPhotoId))
      .map((slot, index) => ({
        id: slot.id,
        localId: slot.id,
        imageUrl: slot.dataUrl || localImageUrls[slot.id] || "",
        timestamp: slot.timestamp,
        slotNumber: index + 1,
        favorite: Boolean(slot.favorite),
        serverId: slot.serverPhotoId
      }));
    const remote = cloudPhotos.map((photo) => ({
      id: photo.id,
      imageUrl: photo.fileUrl,
      timestamp: getTimestamp(photo),
      slotNumber: photo.slotNumber,
      favorite: photo.isFavorite,
      serverId: photo.id
    }));
    return [...remote, ...localPhotos];
  }, [cloudPhotos, slots, localImageUrls]);

  const active = photos.find((photo) => photo.id === selectedId);

  async function deletePhoto(photo: GalleryPhoto) {
    if (!confirm("Hapus foto ini dari galeri?")) return;
    if (photo.serverId) {
      const response = await fetch(`/api/photos/${photo.serverId}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) {
        setCloudError(result.error || "Foto gagal dihapus.");
        return;
      }
      setCloudPhotos((existing) => existing.filter((item) => item.id !== photo.serverId));
      const localCopy = slots.find((slot) => slot.serverPhotoId === photo.serverId);
      if (localCopy) removeSlot(localCopy.id);
    }
    if (photo.localId) removeSlot(photo.localId);
    setSelectedId(null);
  }

  async function togglePhotoFavorite(photo: GalleryPhoto) {
    const nextFavorite = !photo.favorite;
    if (photo.serverId) {
      const response = await fetch(`/api/photos/${photo.serverId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ favorite: nextFavorite })
      });
      const result = await response.json();
      if (!response.ok) {
        setCloudError(result.error || "Favorit gagal diperbarui.");
        return;
      }
      setCloudPhotos((existing) => existing.map((item) => item.id === photo.serverId ? { ...item, isFavorite: nextFavorite } : item));
    }
    if (photo.localId) toggleFavorite(photo.localId);
  }

  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-6 pb-28">
      <h1 className="text-2xl font-bold">Galeri</h1>
      <p className="mt-1 text-sm text-zinc-400">{photos.length} foto tersimpan</p>
      {cloudError && <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">{cloudError}</p>}
      {photos.length === 0 ? (
        <div className="mt-16 text-center text-zinc-500"><div className="mx-auto mb-4 text-5xl">▦</div>{cloudLoaded ? "Belum ada foto" : "Memuat galeri…"}</div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3">
          {photos.map((photo) => (
            <button key={photo.id} onClick={() => setSelectedId(photo.id)} className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10">
              <img src={photo.imageUrl} alt={`Foto slot ${photo.slotNumber}`} className="h-full w-full object-cover" />
              <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-1 text-xs">{photo.slotNumber}</span>
              {photo.favorite && <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-1 text-xs">⭐</span>}
              <span className="absolute bottom-0 left-0 right-0 bg-black/70 px-2 py-2 text-left text-[10px]">{photo.timestamp}</span>
            </button>
          ))}
        </div>
      )}
      {active && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="flex items-center justify-between p-4">
            <button onClick={() => setSelectedId(null)} aria-label="Tutup">×</button>
            <div className="flex gap-4">
              <button onClick={() => void togglePhotoFavorite(active)} className="text-lime">{active.favorite ? "⭐ Favorit" : "☆ Favorit"}</button>
              <button onClick={() => void deletePhoto(active)} className="text-red-400">Hapus</button>
            </div>
          </div>
          <img src={active.imageUrl} alt="Pratinjau foto" className="mx-auto max-h-[calc(100vh-100px)] max-w-full object-contain" />
          <p className="absolute bottom-6 left-0 right-0 text-center text-xs">{active.timestamp}</p>
        </div>
      )}
      <BottomNav />
    </main>
  );
}
