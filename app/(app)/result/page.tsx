"use client";
import Link from "next/link";
import { useCameraStore } from "@/lib/store";

export default function ResultPage() {
  const slot = useCameraStore((state) => state.slots.at(-1));
  return (
    <main className="mx-auto min-h-screen max-w-lg bg-black px-4 py-5">
      <h1 className="text-xl font-bold">Hasil Foto</h1>
      {slot ? (
        <div className="mt-4 overflow-hidden rounded-3xl border border-white/10">
          <img src={slot.dataUrl} alt="Hasil capture" className="max-h-[70vh] w-full object-contain" />
        </div>
      ) : <p className="mt-10 text-center text-zinc-500">Belum ada hasil capture</p>}
      <p className="mt-3 text-center text-xs text-zinc-400">{slot?.timestamp}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button className="rounded-xl border border-lime py-3 text-sm text-lime">Simpan Asli (Tanpa AI)</button>
        <Link href="/gallery" className="rounded-xl bg-lime py-3 text-center text-sm font-bold text-ink">Buka Galeri</Link>
      </div>
    </main>
  );
}
