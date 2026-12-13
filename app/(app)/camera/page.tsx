"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BottomNav from "@/components/layout/BottomNav";
import { useCamera } from "@/lib/camera/useCamera";
import { useFaceDetection } from "@/lib/camera/useFaceDetection";
import { useLuminance } from "@/lib/camera/useLuminance";
import { useBlurDetection } from "@/lib/camera/useBlurDetection";
import { captureFrame } from "@/lib/camera/capture";
import { useCameraStore } from "@/lib/store";
import { formatCaptureTimestamp } from "@/lib/timestamp";
import { useGestureControl, type CameraGesture } from "@/lib/camera/useGestureControl";

export default function CameraPage() {
  const { videoRef, error, resolution, facing, zoomCapability, switchCamera, setZoom } = useCamera();
  const faces = useFaceDetection(videoRef);
  const luminance = useLuminance();
  const blur = useBlurDetection();
  const state = useCameraStore();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [favoriteSlotId, setFavoriteSlotId] = useState<string | null>(null);
  const [gestureMessage, setGestureMessage] = useState("");
  const analysisCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      const canvas = analysisCanvasRef.current;
      if (!canvas) return;
      canvas.width = 160;
      canvas.height = 100;
      const context = canvas.getContext("2d");
      context?.drawImage(video, 0, 0, canvas.width, canvas.height);
      luminance.detect(canvas);
      blur.detect(canvas);
    }, 700);
    return () => window.clearInterval(timer);
  }, [videoRef, luminance.detect, blur.detect]);

  function capture() {
    if (state.slots.length >= 6) return;
    const video = videoRef.current;
    if (!video) return;
    const dataUrl = captureFrame(video, state.ratio, state.mirror);
    if (!dataUrl) return;
    const timestamp = formatCaptureTimestamp();
    state.addSlot({ id: crypto.randomUUID(), dataUrl, timestamp: timestamp.display, filter: state.filter });
  }

  function beginCountdown() {
    if (state.slots.length >= 6) return;
    setCountdown(3);
  }

  const handleGesture = useCallback((gesture: Exclude<CameraGesture, null>) => {
    if (gesture === "open_palm") {
      setGestureMessage("✋ Telapak terbuka — countdown 3 detik");
      beginCountdown();
    } else if (gesture === "peace") {
      const next = state.filter === "Natural" ? "Warm" : state.filter === "Warm" ? "Cool" : state.filter === "Cool" ? "Monokrom" : "Natural";
      state.set({ filter: next });
      setGestureMessage(`✌️ Peace — preview ${next}`);
    } else if (gesture === "thumb") {
      const latest = state.slots.at(-1);
      if (latest) {
        setFavoriteSlotId(latest.id);
        setGestureMessage("👍 Jempol — foto ditandai favorit");
      } else {
        setGestureMessage("👍 Jempol — ambil foto terlebih dahulu");
      }
    } else if (gesture === "fist") {
      setPaused((current) => {
        const next = !current;
        const video = videoRef.current;
        if (video) {
          if (next) video.pause();
          else void video.play();
        }
        setGestureMessage(next ? "👊 Kepalan — preview dijeda" : "👊 Kepalan — preview dilanjutkan");
        return next;
      });
    }
  }, [state, videoRef]);

  const currentGesture = useGestureControl(videoRef, handleGesture, state.slots.length < 6);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      capture();
      setCountdown(null);
      return;
    }
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const filterClass = state.filter === "Warm" ? "sepia(.25) saturate(1.12)" :
    state.filter === "Cool" ? "hue-rotate(8deg) saturate(.9)" :
    state.filter === "Monokrom" ? "grayscale(1)" : "none";
  const previewScale = state.zoom === 0.5 ? 1 : state.zoom;

  async function changeZoom(zoom: number) {
    state.setZoom(zoom);
    if (zoomCapability) {
      await setZoom(zoom);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-lg bg-black pb-24">
      <header className="absolute left-0 right-0 top-0 z-20 mx-auto flex max-w-lg items-center justify-between gap-1 px-3 pt-3">
        <span className="rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-lime">{resolution}</span>
        <span className="rounded-full bg-black/60 px-2.5 py-1 text-xs">🔒 {state.ratio}</span>
        <span className={`rounded-full px-2.5 py-1 text-xs ${state.hdr ? "bg-lime text-ink" : "bg-black/60"}`}>HDR</span>
        <span className="rounded-full bg-black/60 px-2.5 py-1 text-xs">{state.mirror ? "🔄" : "Mir"}</span>
        <span className="rounded-full bg-black/60 px-2.5 py-1 text-xs">Layar 20:9</span>
        <button type="button" onClick={switchCamera} className="rounded-full bg-lime px-2.5 py-1 text-xs font-bold text-ink" title="Ganti kamera depan/belakang">
          {facing === "environment" ? "Kamera Belakang" : "Kamera Depan"}
        </button>
      </header>

      <div className="relative h-[calc(100vh-180px)] min-h-[520px] overflow-hidden bg-zinc-950">
        {error ? (
          <div className="flex h-full items-center justify-center px-8 text-center text-sm text-zinc-400">{error}</div>
        ) : (
          <video ref={videoRef} muted playsInline className="h-full w-full object-cover" style={{ filter: filterClass, transform: `${state.mirror || facing === "user" ? "scaleX(-1) " : ""}scale(${previewScale})` }} />
        )}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] bg-[size:33.333%_33.333%]" />
        {faces.map((face, index) => (
          <div key={index} className="absolute rounded-lg border-2 border-lime/80" style={{ left: `${face.x * 100}%`, top: `${face.y * 100}%`, width: `${face.width * 100}%`, height: `${face.height * 100}%` }} />
        ))}
        <canvas ref={analysisCanvasRef} className="hidden" />

        {countdown !== null && <div className="absolute inset-0 flex items-center justify-center bg-black/30 text-8xl font-bold text-lime">{countdown}</div>}
        {paused && <div className="absolute inset-0 grid place-items-center bg-black/20"><span className="rounded-full bg-black/70 px-5 py-2 text-sm text-lime">Preview Dijeda</span></div>}
        {gestureMessage && <div className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/75 px-3 py-2 text-xs">{gestureMessage}</div>}

        <div className="absolute left-3 top-14 glass rounded-xl px-3 py-2">
          <p className="text-xs text-zinc-400">WAJAH · Luminance</p>
          <div className="mt-1 flex items-center gap-2"><span className="text-lg">{luminance.zone === "optimal" ? "●" : luminance.zone === "gelap" ? "◐" : "☀"}</span><strong>{luminance.value}</strong><span className="text-xs text-lime">{luminance.zone}</span></div>
          <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-zinc-700"><div className="h-full bg-lime" style={{ width: `${luminance.value / 255 * 100}%` }} /></div>
        </div>

        <div className="absolute right-3 top-14 flex flex-col items-end gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${blur.status === "FOKUS" ? "bg-lime text-ink" : "bg-red-500"}`}>{blur.status}</span>
          <span className="rounded-full bg-black/60 px-3 py-1 text-xs">ISO {state.iso}</span>
          <span className="rounded-full bg-black/60 px-3 py-1 text-xs">✋ / ✌️ / 👍 / 👊</span>
          {currentGesture && <span className="rounded-full bg-lime px-3 py-1 text-xs font-bold text-ink">{currentGesture}</span>}
        </div>
      </div>

      <div className="glass px-3 py-3">
        <div className="flex items-center justify-between text-xs">
          <button onClick={() => state.set({ hdr: !state.hdr })} className={state.hdr ? "text-lime" : "text-zinc-400"}>HDR {state.hdr ? "ON" : "OFF"}</button>
          <button onClick={() => state.set({ fairPreview: !state.fairPreview })} className={state.fairPreview ? "text-lime" : "text-zinc-400"}>Fair Preview</button>
          <button onClick={() => state.set({ sharpening: !state.sharpening })} className={state.sharpening ? "text-lime" : "text-zinc-400"}>Sharpening</button>
        </div>

        <div className="mt-3 grid grid-cols-[auto_1fr] items-center gap-3">
          <label className="text-xs text-zinc-400">Exposure</label>
          <input type="range" min="0" max="255" value={state.exposure} onChange={(e) => state.setExposure(Number(e.target.value))} className="accent-lime" />
          <label className="text-xs text-zinc-400">ISO</label>
          <input type="range" min="100" max="3200" step="100" value={state.iso} onChange={(e) => state.setIso(Number(e.target.value))} className="accent-lime" />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex gap-1">
            {[0.5, 1, 2, 3].map((zoom) => (
              <button type="button" key={zoom} onClick={() => void changeZoom(zoom)} className={`h-9 w-11 rounded-full text-xs ${state.zoom === zoom ? "bg-lime font-bold text-ink" : "border border-white/10"}`}>{zoom}×</button>
            ))}
          </div>
          <div className="text-xs text-zinc-400">{state.slots.length}/6</div>
        </div>

        <div className="mt-3 grid grid-cols-6 gap-1">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className={`h-10 overflow-hidden rounded-lg border ${state.slots[index] ? "border-lime" : "border-white/10"}`}>
              {state.slots[index] && <img src={state.slots[index].dataUrl} alt="" className="h-full w-full object-cover" />}
              {state.slots[index]?.id === favoriteSlotId && <span className="absolute -mt-10 ml-1 text-xs">⭐</span>}
            </div>
          ))}
        </div>

        {state.slots.length >= 6 ? (
          <div className="mt-3 flex gap-2"><button disabled className="flex-1 rounded-full bg-zinc-700 py-3 text-sm">Slot penuh</button><button onClick={state.resetSlots} className="rounded-full border border-lime px-4 text-sm text-lime">Sesi Baru</button></div>
        ) : (
          <div className="mt-3 flex items-center justify-center gap-5">
            <button onClick={capture} className="h-14 w-14 rounded-full border-[4px] border-white bg-lime shadow-[0_0_20px_rgba(200,255,74,.25)]" aria-label="Ambil foto" />
            <button type="button" onClick={switchCamera} className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-lime/70 bg-lime/10 text-lime" aria-label="Ganti kamera depan atau belakang" title="Ganti kamera depan/belakang">
              <span className="text-2xl leading-none">↻</span>
              <span className="mt-1 text-[8px] font-bold leading-none">KAMERA</span>
            </button>
            <button onClick={beginCountdown} className="h-12 w-12 rounded-full border border-white/15 text-xs">3s</button>
          </div>
        )}
        <p className="mt-2 text-center text-xs text-zinc-500">Simpan Asli (Tanpa AI) • ✋ capture • ✌️ filter • 👍 favorit • 👊 pause</p>
      </div>
      <BottomNav />
    </main>
  );
}
