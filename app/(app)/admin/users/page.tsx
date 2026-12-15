"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "fotografer";
  isActive: boolean;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "fotografer">("fotografer");

  const loadUsers = useCallback(async () => {
    const response = await fetch("/api/admin/users", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Daftar pengguna gagal dimuat.");
    setUsers(result.users);
  }, []);

  useEffect(() => {
    loadUsers().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Daftar pengguna gagal dimuat."));
  }, [loadUsers]);

  async function createUser(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pengguna gagal dibuat.");
      setName("");
      setEmail("");
      setPassword("");
      setRole("fotografer");
      await loadUsers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pengguna gagal dibuat.");
    } finally {
      setSaving(false);
    }
  }

  async function updateUser(userId: string, method: "PATCH" | "DELETE" | "FORCE_LOGOUT", body?: object) {
    setError("");
    const endpoint = method === "FORCE_LOGOUT"
      ? `/api/admin/users/${userId}/force-logout`
      : `/api/admin/users/${userId}`;
    const response = await fetch(endpoint, {
      method: method === "FORCE_LOGOUT" ? "POST" : method,
      headers: { "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "Perubahan pengguna gagal.");
      return;
    }
    await loadUsers();
  }

  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-6 pb-28">
      <Link href="/admin" className="text-sm text-zinc-400">← Kembali</Link>
      <h1 className="mt-4 text-2xl font-bold">Kelola User</h1>
      {error && <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      <form onSubmit={createUser} className="glass mt-5 space-y-3 rounded-2xl p-4">
        <h2 className="font-semibold">Tambah pengguna</h2>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nama" required className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2" />
        <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="Email" required className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2" />
        <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={12} placeholder="Password (minimal 12 karakter)" required className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2" />
        <select value={role} onChange={(event) => setRole(event.target.value as typeof role)} className="w-full rounded-xl border border-white/10 bg-panel px-3 py-2">
          <option value="fotografer">Fotografer</option>
          <option value="admin">Admin</option>
        </select>
        <button disabled={saving} className="w-full rounded-xl bg-lime py-3 font-semibold text-ink disabled:opacity-50">{saving ? "Menyimpan…" : "Tambah Pengguna"}</button>
      </form>

      <div className="mt-5 space-y-3">
        {users.map((user) => (
          <article key={user.id} className="glass rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-semibold">{user.name}</p><p className="text-xs text-zinc-400">{user.email}</p><p className="mt-1 text-xs text-lime">{user.role} · {user.isActive ? "Aktif" : "Nonaktif"}</p></div>
              <select aria-label={`Role ${user.name}`} value={user.role} onChange={(event) => void updateUser(user.id, "PATCH", { role: event.target.value })} className="rounded-lg border border-white/10 bg-panel px-2 py-1 text-xs">
                <option value="fotografer">Fotografer</option><option value="admin">Admin</option>
              </select>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => void updateUser(user.id, "FORCE_LOGOUT")} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Force logout</button>
              <button onClick={() => void updateUser(user.id, "PATCH", { isActive: !user.isActive })} className="rounded-lg border border-white/10 px-3 py-2 text-xs">{user.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
            </div>
          </article>
        ))}
        {users.length === 0 && !error && <p className="text-center text-sm text-zinc-500">Memuat daftar pengguna…</p>}
      </div>
    </main>
  );
}
