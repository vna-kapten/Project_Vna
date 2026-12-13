import Link from "next/link";

export default function AdminUsersPage() {
  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-6">
      <Link href="/admin" className="text-sm text-zinc-400">← Kembali</Link>
      <h1 className="mt-4 text-2xl font-bold">Kelola User</h1>
      <div className="mt-5 glass rounded-2xl p-4">
        <div className="grid grid-cols-[1fr_auto] gap-2 text-sm"><span>admin@smartlens.local</span><span className="text-lime">admin</span><span>budi@smartlens.local</span><span>fotografer</span><span>siti@smartlens.local</span><span>fotografer</span></div>
      </div>
      <button className="mt-5 w-full rounded-xl bg-lime py-3 font-bold text-ink">Tambah Pengguna</button>
    </main>
  );
}
