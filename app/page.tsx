import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <div className="mb-8 h-24 w-24 rounded-[32px] border border-lime/40 bg-lime/10 flex items-center justify-center text-5xl">◉</div>
      <p className="text-lime text-sm tracking-[0.35em] uppercase">Smart Capture</p>
      <h1 className="mt-3 text-5xl font-semibold tracking-tight">Smart Lens<br /><span className="text-lime">Studio</span></h1>
      <p className="mt-5 max-w-md text-zinc-400">Studio kamera profesional dengan pendamping AI yang tidak mengubah foto asli.</p>
      <div className="mt-10 flex gap-3">
        <Link href="/camera" className="rounded-full bg-lime px-7 py-4 font-bold text-ink">Buka Kamera</Link>
        <Link href="/login" className="rounded-full border border-white/15 px-7 py-4">Masuk</Link>
      </div>
    </main>
  );
}
