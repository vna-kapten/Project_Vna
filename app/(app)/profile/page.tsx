"use client";
import BottomNav from "@/components/layout/BottomNav";

export default function ProfilePage() {
  return (
    <main className="mx-auto min-h-screen max-w-xl px-5 py-7 pb-28">
      <h1 className="text-2xl font-bold">Profil</h1>
      <div className="mt-6 glass rounded-2xl p-5">
        <div className="flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-full bg-lime text-xl font-bold text-ink">B</div><div><p className="font-semibold">Budi Santoso</p><p className="text-sm text-zinc-400">fotografer • budi@smartlens.local</p></div></div>
        <p className="mt-5 text-xs text-zinc-500">Sesi aktif: perangkat ini • otomatis logout dalam 2 jam</p>
      </div>
      <div className="mt-4 space-y-3">
        <button className="glass w-full rounded-xl px-4 py-4 text-left">Ubah password</button>
        <button className="glass w-full rounded-xl px-4 py-4 text-left">Sesi aktif & perangkat</button>
      </div>
      <BottomNav />
    </main>
  );
}
