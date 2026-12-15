"use client";
import Link from "next/link";
import BottomNav from "@/components/layout/BottomNav";
import { useCallback, useEffect, useState } from "react";

type AdminUser = {
  id: string;
  name: string;
  role: string;
  active: boolean;
  slots: number;
};

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [activeUsers, setActiveUsers] = useState(0);
  const [error, setError] = useState("");

  const loadSlots = useCallback(async () => {
    const response = await fetch("/api/admin/slots", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Gagal memuat slot pengguna.");
    setUsers(result.users);
    setActiveUsers(result.activeUsers);
  }, []);

  useEffect(() => {
    loadSlots().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Gagal memuat slot pengguna."));
  }, [loadSlots]);

  async function resetSlots(userId: string) {
    if (!confirm("Akhiri sesi aktif dan reset slot pengguna ini?")) return;
    setError("");
    const response = await fetch("/api/admin/slots", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId })
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "Reset slot gagal.");
      return;
    }
    await loadSlots();
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-6 pb-28 sm:px-6">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-lime/15 via-cyan/10 to-violet-500/10 p-5 shadow-2xl shadow-black/20 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-cyan/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-44 w-44 rounded-full bg-lime/10 blur-3xl" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-lime">ADMIN PANEL</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Slot Pengguna</h1>
            <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-300">Pantau sesi aktif dan kelola akses pengguna studio.</p>
          </div>
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/5 text-xl shadow-inner shadow-white/5" aria-hidden="true">
            ✦
          </div>
        </div>
      </section>

      <section className="mt-4 grid grid-cols-2 gap-3" aria-label="Ringkasan pengguna">
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_12px_rgba(200,255,74,.7)]" />
            Sedang aktif
          </div>
          <p className="mt-2 text-2xl font-bold text-lime">{activeUsers}<span className="ml-1 text-sm font-medium text-zinc-500">/ 5</span></p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-lime to-cyan transition-all" style={{ width: `${Math.min(activeUsers / 5, 1) * 100}%` }} />
          </div>
        </div>
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-cyan shadow-[0_0_12px_rgba(102,217,255,.7)]" />
            Terdaftar
          </div>
          <p className="mt-2 text-2xl font-bold text-cyan">{users.length}<span className="ml-1 text-sm font-medium text-zinc-500">pengguna</span></p>
          <p className="mt-2 text-xs text-zinc-500">Maksimal 6 foto per sesi</p>
        </div>
      </section>

      {error && <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      <div className="mt-5 space-y-3">
        {users.map((user) => (
          <div key={user.id} className={`glass rounded-2xl p-4 transition-colors ${user.active ? "border-lime/20" : "border-white/10"}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-sm font-bold ${user.active ? "bg-lime/15 text-lime" : "bg-cyan/10 text-cyan"}`}>
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{user.name}</p>
                  <p className="mt-1 text-xs capitalize text-zinc-400">{user.role}</p>
                </div>
              </div>
              <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${user.active ? "border-lime/20 bg-lime/10 text-lime" : "border-white/10 bg-white/5 text-zinc-400"}`}>
                {user.active ? "● Aktif" : "Offline"}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <div className="flex-1">
                <div className="mb-1.5 flex justify-between text-[11px] text-zinc-400">
                  <span>Foto sesi</span><span>{user.slots}/6</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan to-violet-400" style={{ width: `${Math.min(user.slots / 6, 1) * 100}%` }} />
                </div>
              </div>
              <button onClick={() => void resetSlots(user.id)} className="shrink-0 rounded-xl border border-white/10 bg-white/[.03] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-rose-400/30 hover:bg-rose-400/10 hover:text-rose-200">
                Reset slot
              </button>
            </div>
          </div>
        ))}
      </div>
      {users.length === 0 && !error && <div className="glass mt-5 rounded-2xl p-8 text-center text-sm text-zinc-400"><span className="mb-2 block text-2xl text-cyan">◌</span>Memuat daftar pengguna…</div>}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link href="/admin/users" className="group rounded-2xl border border-cyan/20 bg-gradient-to-br from-cyan/10 to-blue-500/5 p-4 transition hover:border-cyan/40 hover:from-cyan/15">
          <span className="mb-3 grid h-9 w-9 place-items-center rounded-xl bg-cyan/15 text-cyan" aria-hidden="true">♙</span>
          <span className="block font-semibold">Kelola User</span>
          <span className="mt-1 block text-xs text-zinc-400">Tambah dan atur akun</span>
        </Link>
        <Link href="/admin/logs" className="group rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-400/10 to-fuchsia-500/5 p-4 transition hover:border-violet-300/40 hover:from-violet-400/15">
          <span className="mb-3 grid h-9 w-9 place-items-center rounded-xl bg-violet-400/15 text-violet-200" aria-hidden="true">◷</span>
          <span className="block font-semibold">Log Aktivitas</span>
          <span className="mt-1 block text-xs text-zinc-400">Lihat riwayat studio</span>
        </Link>
      </div>
      <BottomNav />
    </main>
  );
}
