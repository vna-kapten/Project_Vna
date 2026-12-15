import Link from "next/link";

export default function Home() {
  return (
    <main className="home-aurora relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-12 text-center sm:py-16">
      <div className="home-orbit home-orbit-one" aria-hidden="true" />
      <div className="home-orbit home-orbit-two" aria-hidden="true" />
      <section className="home-content relative z-10 w-full max-w-xl">
        <div className="lens-mark mx-auto mb-7 flex h-24 w-24 items-center justify-center rounded-[30px] border border-white/20 text-5xl text-lime sm:h-28 sm:w-28">
          <span className="drop-shadow-[0_0_18px_rgba(200,255,74,.55)]">◉</span>
        </div>
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-lime/20 bg-lime/[.07] px-3.5 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-lime shadow-[0_0_10px_rgba(200,255,74,.8)]" />
          <p className="text-[10px] font-bold tracking-[0.32em] text-lime uppercase sm:text-xs">Smart Capture</p>
        </div>
        <h1 className="mt-5 text-[2.8rem] font-semibold leading-[1.04] tracking-tight sm:text-6xl">
          Smart Lens
          <br />
          <span className="title-gradient">Studio</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-zinc-300 sm:text-base sm:leading-7">
          Studio kamera profesional dengan pendamping AI yang membantu setiap momen tampil istimewa—tanpa mengubah foto asli.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="feature-chip feature-chip-lime"><span>✦</span> Kamera Pro</span>
          <span className="feature-chip feature-chip-cyan"><span>✧</span> AI Assist</span>
          <span className="feature-chip feature-chip-violet"><span>◉</span> Foto Tetap Asli</span>
        </div>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/camera" className="hero-button rounded-full bg-gradient-to-r from-lime to-[#d8ff78] px-8 py-4 font-bold text-ink">
            Buka Kamera <span className="ml-1" aria-hidden="true">→</span>
          </Link>
          <Link href="/login" className="hero-button-secondary rounded-full border border-white/15 px-8 py-4 font-semibold">
            Masuk
          </Link>
        </div>
      </section>
    </main>
  );
}
