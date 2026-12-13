"use client";
import Link from "next/link";
import BottomNav from "@/components/layout/BottomNav";

export default function AdminPage() {
  const users = [
    { name: "Budi", slots: 3, role: "fotografer", active: true },
    { name: "Siti", slots: 1, role: "fotografer", active: true },
    { name: "Andi", slots: 0, role: "fotografer", active: false }
  ];
  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-6 pb-28">
      <div className="flex items-center justify-between"><div><p className="text-xs text-lime">ADMIN PANEL</p><h1 className="text-2xl font-bold">Slot Pengguna</h1></div><span className="rounded-full border border-lime/30 px-3 py-1 text-xs">2 / 5 aktif</span></div>
      <div className="mt-5 space-y-3">
        {users.map((user) => (
          <div key={user.name} className="glass rounded-2xl p-4">
            <div className="flex items-center justify-between"><div><p className="font-semibold">{user.name} <span className={`ml-2 text-xs ${user.active ? "text-lime" : "text-zinc-500"}`}>{user.active ? "● Aktif" : "Offline"}</span></p><p className="mt-1 text-xs text-zinc-400">{user.role} • {user.slots}/6 slot</p></div><button className="rounded-lg border border-white/10 px-3 py-2 text-xs">Reset slot</button></div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link href="/admin/users" className="glass rounded-xl py-4 text-center">Kelola User</Link>
        <Link href="/admin/logs" className="glass rounded-xl py-4 text-center">Log Aktivitas</Link>
      </div>
      <BottomNav />
    </main>
  );
}
