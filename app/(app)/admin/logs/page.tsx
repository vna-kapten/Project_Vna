import Link from "next/link";

export default function AdminLogsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-6">
      <Link href="/admin" className="text-sm text-zinc-400">← Kembali</Link>
      <h1 className="mt-4 text-2xl font-bold">Log Aktivitas</h1>
      <div className="mt-5 space-y-2">
        {["Budi • capture slot 3", "Siti • login berhasil", "Admin • reset slot Budi"].map((item) => (
          <div key={item} className="glass rounded-xl px-4 py-3 text-sm">{item}<span className="float-right text-xs text-zinc-500">HH:MM:SS • DD MMM YYYY</span></div>
        ))}
      </div>
    </main>
  );
}
