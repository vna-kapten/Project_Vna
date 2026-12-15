"use client";

import { useRouter } from "next/navigation";
import { useCameraStore } from "@/lib/store";
import { useState } from "react";

export default function SetupPage() {
  const router = useRouter();
  const state = useCameraStore();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function startSession() {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ratio: state.ratio, mode: state.mode, lens: state.lens })
      });
      if (response.ok) {
        const result = await response.json();
        state.setPhotoSessionId(result.session.id);
        state.lockRatio();
      } else if (response.status === 401) {
        state.setPhotoSessionId(null);
      } else {
        const result = await response.json();
        setError(result.error || "Sesi tidak dapat dibuat.");
        return;
      }
      router.push("/camera");
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="mx-auto min-h-screen max-w-xl px-5 py-8">
      <p className="text-lime text-xs tracking-[0.25em]">SETUP SESI</p>
      <h1 className="mt-2 text-3xl font-bold">Konfigurasi kamera</h1>
      <p className="mt-2 text-sm text-zinc-400">Rasio akan dikunci setelah sesi dimulai.</p>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold">Rasio capture</h2>
        <div className="grid grid-cols-2 gap-3">
          {(["4:5", "16:9"] as const).map((ratio) => (
            <button key={ratio} onClick={() => state.setRatio(ratio)} className={`flex h-28 flex-col items-center justify-center rounded-2xl border ${state.ratio === ratio ? "border-lime bg-lime/10" : "border-white/10"}`}>
              <span className={`border border-current ${ratio === "4:5" ? "h-16 w-12" : "h-10 w-20"}`} />
              <span className="mt-3 font-semibold">{ratio}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-7">
        <h2 className="mb-3 text-sm font-semibold">Mode kamera</h2>
        <div className="grid grid-cols-2 gap-2">
          {[
            ["normal", "Studio"], ["underwater", "Underwater"], ["anti_silau", "Anti-Silau"], ["astro", "Astro"]
          ].map(([value, label]) => (
            <button key={value} onClick={() => state.setMode(value as typeof state.mode)} className={`rounded-xl border px-4 py-3 text-left ${state.mode === value ? "border-lime text-lime" : "border-white/10 text-zinc-300"}`}>{label}</button>
          ))}
        </div>
      </section>

      <section className="mt-7">
        <h2 className="mb-3 text-sm font-semibold">Lensa</h2>
        <div className="grid grid-cols-3 gap-2">
          {([["ultrawide", "0.5×"], ["wide", "1×"], ["tele_2x", "2×"]] as const).map(([value, label]) => (
            <button key={value} onClick={() => state.setLens(value)} className={`rounded-xl border py-3 ${state.lens === value ? "border-lime bg-lime text-ink" : "border-white/10"}`}>{label}</button>
          ))}
        </div>
      </section>

      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
      <button onClick={() => void startSession()} disabled={loading} className="mt-9 w-full rounded-full bg-lime py-4 font-bold text-ink disabled:opacity-50">{loading ? "Menyiapkan sesi…" : "Mulai Sesi"}</button>
    </main>
  );
}
