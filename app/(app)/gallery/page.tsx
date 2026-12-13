"use client";

import BottomNav from "@/components/layout/BottomNav";
import { useCameraStore } from "@/lib/store";
import { useState } from "react";

export default function GalleryPage() {
  const { slots, removeSlot } = useCameraStore();
  const [selected, setSelected] = useState<string | null>(null);
  const active = slots.find((slot) => slot.id === selected);
  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-6 pb-28">
      <h1 className="text-2xl font-bold">Galeri</h1>
      <p className="mt-1 text-sm text-zinc-400">{slots.length} foto dalam sesi aktif</p>
      {slots.length === 0 ? (
        <div className="mt-16 text-center text-zinc-500"><div className="mx-auto mb-4 text-5xl">▦</div>Belum ada foto</div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3">
          {slots.map((slot, index) => (
            <button key={slot.id} onClick={() => setSelected(slot.id)} className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10">
              <img src={slot.dataUrl} alt={`Foto slot ${index + 1}`} className="h-full w-full object-cover" />
              <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-1 text-xs">{index + 1}</span>
              <span className="absolute bottom-0 left-0 right-0 bg-black/70 px-2 py-2 text-left text-[10px]">{slot.timestamp}</span>
            </button>
          ))}
        </div>
      )}
      {active && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="flex items-center justify-between p-4"><button onClick={() => setSelected(null)}>×</button><button onClick={() => confirm("Hapus foto dari slot?") && removeSlot(active.id)} className="text-red-400">Hapus</button></div>
          <img src={active.dataUrl} alt="Pratinjau" className="mx-auto max-h-[calc(100vh-100px)] max-w-full object-contain" />
          <p className="absolute bottom-6 left-0 right-0 text-center text-xs">{active.timestamp}</p>
        </div>
      )}
      <BottomNav />
    </main>
  );
}
