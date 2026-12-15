"use client";
import Link from "next/link";
import { useCameraStore } from "@/lib/store";
import { getLocalPhoto } from "@/lib/photo-storage";
import { useEffect, useState } from "react";

export default function ResultPage() {
  const slot = useCameraStore((state) => state.slots[state.slots.length - 1] ?? null);
  const [restoredImage, setRestoredImage] = useState("");

  useEffect(() => {
    if (!slot || slot.dataUrl) {
      setRestoredImage("");
      return;
    }
    let cancelled = false;
    void getLocalPhoto(slot.id)
      .then((image) => {
        if (!cancelled) setRestoredImage(image ?? "");
      })
      .catch((error: unknown) => console.error("Could not restore result photo.", error));
    return () => { cancelled = true; };
  }, [slot?.id, slot?.dataUrl]);

  const image = slot?.dataUrl || restoredImage;
  function saveOriginal() {
    if (!slot || !image) return;
    const link = document.createElement("a");
    const stamp = slot.timestamp.replace(/[^\d]/g, "").slice(0, 14);
    link.href = image;
    link.download = `photo_original_slot${Math.max(1, useCameraStore.getState().slots.indexOf(slot) + 1)}_${stamp || Date.now()}.jpg`;
    link.click();
  }
  return (
    <main className="mx-auto min-h-screen max-w-lg bg-black px-4 py-5">
      <h1 className="text-xl font-bold">Hasil Foto</h1>
      {slot ? (
        <div className="mt-4 overflow-hidden rounded-3xl border border-white/10">
          {image ? <img src={image} alt="Hasil capture" className="max-h-[70vh] w-full object-contain" /> : <p className="p-8 text-center text-sm text-zinc-400">Memuat foto…</p>}
        </div>
      ) : <p className="mt-10 text-center text-zinc-500">Belum ada hasil capture</p>}
      <p className="mt-3 text-center text-xs text-zinc-400">{slot?.timestamp}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={saveOriginal} disabled={!image} className="rounded-xl border border-lime py-3 text-sm text-lime disabled:opacity-40">Simpan Asli (Tanpa AI)</button>
        <Link href="/gallery" className="rounded-xl bg-lime py-3 text-center text-sm font-bold text-ink">Buka Galeri</Link>
      </div>
    </main>
  );
}
