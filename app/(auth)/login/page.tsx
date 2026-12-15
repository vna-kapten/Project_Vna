"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [activeUsers, setActiveUsers] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/login")
      .then(async (response) => {
        const result = await response.json();
        if (response.ok) setActiveUsers(result.activeUsers);
      })
      .catch(() => undefined);
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json();
      if (!response.ok) setError(result.error || "Login gagal.");
      else router.push(result.role === "admin" ? "/admin" : "/setup");
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5">
      <form onSubmit={submit} className="glass w-full max-w-sm rounded-3xl p-7">
        <div className="mb-8 flex items-center justify-between">
          <div><p className="text-lime text-xs">SMART LENS</p><h1 className="mt-1 text-2xl font-bold">Masuk</h1></div>
          <span className="text-xs text-zinc-400">{activeUsers === null ? "— / 5" : `${activeUsers} / 5`}</span>
        </div>
        <label className="block text-sm text-zinc-300">Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-lime" type="email" required />
        </label>
        <label className="mt-4 block text-sm text-zinc-300">Password
          <input value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-lime" type="password" required />
        </label>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        <button disabled={loading} className="mt-6 w-full rounded-xl bg-lime py-3 font-bold text-ink disabled:opacity-50">{loading ? "Memeriksa akun…" : "Masuk"}</button>
        <p className="mt-5 text-center text-xs text-zinc-500">Slot aktif: {activeUsers ?? "—"}/5 pengguna</p>
      </form>
    </main>
  );
}
