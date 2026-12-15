"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Activity = {
  id: string;
  action: string;
  detail: unknown;
  createdAt: string;
  user: { name: string; email: string } | null;
};

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<Activity[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/logs", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Log gagal dimuat.");
        setLogs(result.logs);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Log gagal dimuat."));
  }, []);

  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-6 pb-28">
      <Link href="/admin" className="text-sm text-zinc-400">← Kembali</Link>
      <h1 className="mt-4 text-2xl font-bold">Log Aktivitas</h1>
      {error && <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      <div className="mt-5 space-y-2">
        {logs.map((log) => (
          <article key={log.id} className="glass rounded-xl px-4 py-3">
            <p className="text-sm">{log.user?.name || "Sistem"} · {log.action.replace(/_/g, " ")}</p>
            <p className="mt-1 text-[11px] text-zinc-500">{new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(log.createdAt))}</p>
            {log.detail !== null && log.detail !== undefined && <p className="mt-1 break-all text-[10px] text-zinc-500">{JSON.stringify(log.detail)}</p>}
          </article>
        ))}
        {logs.length === 0 && !error && <p className="mt-8 text-center text-sm text-zinc-500">Belum ada log aktivitas.</p>}
      </div>
    </main>
  );
}
