"use client";

import BottomNav from "@/components/layout/BottomNav";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type ProfileData = {
  user: { id: string; name: string; email: string; role: string };
  sessions: { id: string; device: string | null; userAgent: string | null; lastSeen: string; createdAt: string }[];
  currentSessionId: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Profil gagal dimuat.");
        setProfile(result);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Profil gagal dimuat."));
  }, []);

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    const response = await fetch("/api/auth/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword })
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "Password gagal diperbarui.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setMessage(result.message);
  }

  async function logout() {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) {
      const result = await response.json();
      setError(result.error || "Logout gagal.");
      return;
    }
    router.push("/login");
  }

  return (
    <main className="mx-auto min-h-screen max-w-xl px-5 py-7 pb-28">
      <h1 className="text-2xl font-bold">Profil</h1>
      {error && <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {profile ? (
        <>
          <div className="mt-6 glass rounded-2xl p-5">
            <div className="flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-full bg-lime text-xl font-bold text-ink">{profile.user.name.slice(0, 1).toUpperCase()}</div><div><p className="font-semibold">{profile.user.name}</p><p className="text-sm text-zinc-400">{profile.user.role} · {profile.user.email}</p></div></div>
            <p className="mt-5 text-xs text-zinc-500">Sesi login berakhir setelah 2 jam atau 60 detik tanpa heartbeat.</p>
          </div>

          <section className="mt-5">
            <h2 className="mb-2 font-semibold">Sesi aktif ({profile.sessions.length})</h2>
            <div className="space-y-2">
              {profile.sessions.map((session) => (
                <div key={session.id} className="glass rounded-xl p-3 text-xs">
                  <p>{session.device || session.userAgent || "Perangkat tidak diketahui"}{session.id === profile.currentSessionId && <span className="ml-2 text-lime">Perangkat ini</span>}</p>
                  <p className="mt-1 text-zinc-500">Aktif sejak {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(session.createdAt))}</p>
                </div>
              ))}
            </div>
          </section>

          <form onSubmit={changePassword} className="glass mt-5 space-y-3 rounded-2xl p-4">
            <h2 className="font-semibold">Ubah password</h2>
            <input value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} type="password" placeholder="Password saat ini" required className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2" />
            <input value={newPassword} onChange={(event) => setNewPassword(event.target.value)} type="password" minLength={12} placeholder="Password baru (minimal 12 karakter)" required className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2" />
            {message && <p className="text-sm text-lime">{message}</p>}
            <button className="w-full rounded-xl border border-white/10 py-3">Simpan password</button>
          </form>
          <button onClick={() => void logout()} className="mt-4 w-full rounded-xl border border-red-500/30 py-4 text-red-300">Keluar</button>
        </>
      ) : (
        !error && <p className="mt-8 text-center text-sm text-zinc-500">Memuat profil…</p>
      )}
      {!profile && error && <Link href="/login" className="mt-4 block text-center text-lime">Masuk ke akun</Link>}
      <BottomNav />
    </main>
  );
}
