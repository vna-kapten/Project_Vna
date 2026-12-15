"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/layout/BottomNav";
import { useCamera } from "@/lib/camera/useCamera";
import { useFaceDetection } from "@/lib/camera/useFaceDetection";
import { useLuminance } from "@/lib/camera/useLuminance";
import { useBlurDetection } from "@/lib/camera/useBlurDetection";
import { captureFrame } from "@/lib/camera/capture";
import { useCameraStore } from "@/lib/store";
import { formatCaptureTimestamp } from "@/lib/timestamp";
import { useGestureControl, type CameraGesture } from "@/lib/camera/useGestureControl";
import { getLocalPhotoObjectUrl, saveLocalPhoto } from "@/lib/photo-storage";
import type { CameraLens } from "@/lib/camera/useCamera";
import GuideFrame from "@/components/camera/GuideFrame";
import { useFocusPeaking } from "@/lib/camera/useFocusPeaking";
import { usePreviewStabilizer } from "@/lib/camera/usePreviewStabilizer";

export default function CameraPage() {
  const router = useRouter();
  const { videoRef, error, resolution, facing, availableLenses, ultrawideZoomSupported, lensError, start, switchCamera, switchLens, setZoom, setAstroMode, setManualFocus, tapToFocus, setStabilizer, setHdr, setIsoAndExposure } = useCamera();
  const faces = useFaceDetection(videoRef);
  const luminance = useLuminance();
  const blur = useBlurDetection();
  const focusPeaking = useFocusPeaking();
  const state = useCameraStore();
  const previewStabilizer = usePreviewStabilizer(state.stabilizer);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [gestureMessage, setGestureMessage] = useState("");
  const [pausedFrame, setPausedFrame] = useState<string | null>(null);
  const [uploadMessage, setUploadMessage] = useState("");
  const [cameraMessage, setCameraMessage] = useState("");
  const [screenAspect, setScreenAspect] = useState("19.5:9");
  const [profile, setProfile] = useState<{ user: { name: string; role: string } } | null>(null);
  const [profileError, setProfileError] = useState("");
  const [digitalZoom, setDigitalZoom] = useState(false);
  const [reviewPhotoId, setReviewPhotoId] = useState<string | null>(null);
  const [reviewImage, setReviewImage] = useState<string | null>(null);
  const [slotImages, setSlotImages] = useState<Record<string, string>>({});
  const [reviewError, setReviewError] = useState("");
  const analysisCanvasRef = useRef<HTMLCanvasElement>(null);
  const initialLensApplied = useRef(false);
  const astroInitialized = useRef(false);
  const astroFacing = useRef<"environment" | "user" | null>(null);
  const [manualFocus, setManualFocusValue] = useState(0.5);
  const focusHoldRef = useRef<number | null>(null);
  const captureInFlightRef = useRef(false);
  const pinchStartRef = useRef<{ distance: number; zoom: number } | null>(null);
  const pinchLastMoveRef = useRef(0);
  const pinchZoomInFlightRef = useRef(false);
  const facesRef = useRef(faces);
  useEffect(() => { facesRef.current = faces; }, [faces]);

  useEffect(() => {
    const updateAspect = () => {
      const ratio = window.innerWidth / window.innerHeight;
      setScreenAspect(ratio <= 0.47 ? "20:9" : ratio <= 0.51 ? "19.5:9" : ratio <= 0.57 ? "18:9" : "16:9");
    };
    updateAspect();
    window.addEventListener("resize", updateAspect);
    window.addEventListener("orientationchange", updateAspect);
    return () => {
      window.removeEventListener("resize", updateAspect);
      window.removeEventListener("orientationchange", updateAspect);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          if (response.status !== 401 && active) setProfileError("Profil pengguna tidak tersedia.");
          return;
        }
        if (active) setProfile(result);
      })
      .catch(() => {
        if (active) setProfileError("Profil pengguna tidak tersedia.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const missing = state.slots.filter((slot) => !slot.dataUrl);
    if (!missing.length) return;
    let cancelled = false;
    void Promise.all(missing.map(async (slot) => [slot.id, await getLocalPhotoObjectUrl(slot.id)] as const))
      .then((restored) => {
        if (cancelled) return;
        setSlotImages((current) => {
          const next = { ...current };
          for (const [id, image] of restored) if (image) next[id] = image;
          return next;
        });
      })
      .catch((cause: unknown) => {
        console.error("Could not restore local camera photos.", cause);
        setUploadMessage("Foto lama tidak dapat dipulihkan dari penyimpanan perangkat.");
      });
    return () => { cancelled = true; };
  }, [state.slots]);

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
      luminance.detect(canvas, facesRef.current);
      blur.detect(canvas);
    }, 700);
    return () => window.clearInterval(timer);
  }, [videoRef, luminance.detect, blur.detect]);

  useEffect(() => {
    if (facing !== "environment") {
      initialLensApplied.current = false;
      return;
    }
    if (!availableLenses.length || initialLensApplied.current) return;
    initialLensApplied.current = true;
    if (state.lens === "wide") return;
    void switchLens(state.lens).then((switched) => {
      if (!switched) {
        if (state.lens === "ultrawide" && ultrawideZoomSupported) {
          void setZoom(0.5).then((applied) => {
            if (!applied) {
              setCameraMessage("Ultra Wide 0,5× tidak dapat diaktifkan dari browser.");
              return;
            }
            state.setZoom(0.5);
            setDigitalZoom(false);
          });
          return;
        }
        setCameraMessage(lensError || "Lensa pilihan tidak tersedia pada perangkat ini.");
        return;
      }
      state.setZoom(state.lens === "ultrawide" ? 0.5 : 2);
      setDigitalZoom(false);
    });
  }, [availableLenses, facing, state.lens, state.setZoom, switchLens, lensError, ultrawideZoomSupported, setZoom]);

  useEffect(() => {
    if (astroFacing.current !== facing) {
      astroFacing.current = facing;
      astroInitialized.current = false;
    }
    if (state.mode !== "astro") {
      astroInitialized.current = false;
      return;
    }
    if (!availableLenses.length || astroInitialized.current) return;
    astroInitialized.current = true;
    void setAstroMode(true).then((applied) => {
      setCameraMessage(applied
        ? "Astro aktif: exposure panjang didukung kamera."
        : "Astro aktif, tetapi kamera/browser tidak menyediakan kontrol exposure panjang.");
    });
  }, [state.mode, facing, availableLenses, setAstroMode]);

  const capture = useCallback(async () => {
    if (captureInFlightRef.current || reviewPhotoId) return;
    captureInFlightRef.current = true;
    if (state.slots.length >= 6) {
      captureInFlightRef.current = false;
      return;
    }
    const video = videoRef.current;
    if (!video || video.readyState < 2) {
      setCameraMessage("Kamera belum siap. Tunggu pratinjau stabil.");
      captureInFlightRef.current = false;
      return;
    }
    const effectiveMirror = state.mirror || facing === "user";
    let dataUrl: string | null;
    try {
      dataUrl = captureFrame(video, state.ratio, effectiveMirror, digitalZoom ? state.zoom : 1);
    } catch (cause) {
      console.error("Could not encode captured camera frame.", cause);
      setCameraMessage("Foto gagal diproses karena memori kamera penuh. Tutup pratinjau lain lalu coba lagi.");
      captureInFlightRef.current = false;
      return;
    }
    if (!dataUrl) {
      setCameraMessage("Frame belum siap untuk ditangkap.");
      captureInFlightRef.current = false;
      return;
    }
    const timestamp = formatCaptureTimestamp();
    const localId = typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    state.addSlot({ id: localId, dataUrl: "", timestamp: timestamp.display, filter: state.filter });
    setReviewImage(dataUrl);
    setUploadMessage("");
    let localSaved = true;
    try {
      await saveLocalPhoto(localId, dataUrl);
      const localImageUrl = await getLocalPhotoObjectUrl(localId);
      if (localImageUrl) setSlotImages((current) => ({ ...current, [localId]: localImageUrl }));
    } catch (cause) {
      localSaved = false;
      console.error("Could not persist captured photo locally.", cause);
    }
    try {
      if (dataUrl.length > 3_300_000) {
        setUploadMessage(localSaved
          ? "Foto tersimpan di perangkat. Ukuran foto melebihi batas upload server; Anda tetap bisa lanjut sampai 6 foto."
          : "Ukuran foto melebihi batas upload server dan penyimpanan perangkat gagal.");
        return;
      }
      const response = await fetch("/api/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataUrl,
          ratio: state.ratio,
          sessionId: state.photoSessionId || undefined,
          slotNumber: state.slots.length + 1,
          capturedAt: timestamp.iso,
          width: video.videoWidth,
          height: video.videoHeight,
          iso: state.iso,
          lens: state.lens,
          mode: state.mode
        })
      });
      if (response.status === 401) {
        setUploadMessage(localSaved
          ? "Foto tersimpan di perangkat. Login untuk sinkronisasi cloud."
          : "Foto hanya tersedia sampai sesi ini berakhir; penyimpanan perangkat gagal.");
        return;
      }
      const result = await response.json();
      if (!response.ok) {
        setUploadMessage(result.error || "Upload foto gagal.");
        return;
      }
      if (!state.photoSessionId && result.sessionId) state.setPhotoSessionId(result.sessionId);
      if (result.photo?.id) state.setServerPhotoId(localId, result.photo.id);
      setUploadMessage(localSaved
        ? "Foto tersimpan ke galeri cloud dan perangkat."
        : "Foto tersimpan ke galeri cloud, tetapi penyimpanan perangkat gagal.");
    } catch {
      setUploadMessage(localSaved
        ? "Foto tetap tersimpan di perangkat; upload cloud gagal."
        : "Upload cloud gagal dan penyimpanan perangkat juga gagal.");
    } finally {
      setReviewError("");
      if (localSaved) state.clearSlotImage(localId);
      setReviewPhotoId(localId);
      captureInFlightRef.current = false;
    }
  }, [reviewPhotoId, state.slots.length, state.ratio, state.mirror, facing, state.filter, state.addSlot, state.clearSlotImage, state.photoSessionId, state.setPhotoSessionId, state.setServerPhotoId, state.iso, state.lens, state.mode, state.zoom, digitalZoom, videoRef]);

  async function retakePhoto() {
    const photo = useCameraStore.getState().slots.find((slot) => slot.id === reviewPhotoId);
    if (!photo) {
      setReviewPhotoId(null);
      return;
    }

    if (photo.serverPhotoId) {
      try {
        const response = await fetch(`/api/photos/${photo.serverPhotoId}`, { method: "DELETE" });
        const result = await response.json();
        if (!response.ok) {
          setReviewError(result.error || "Foto cloud gagal dihapus. Foto belum diubah.");
          return;
        }
      } catch {
        setReviewError("Tidak dapat menghubungi server untuk menghapus foto. Foto belum diubah.");
        return;
      }
    }

    useCameraStore.getState().removeSlot(photo.id);
    setReviewPhotoId(null);
    setReviewImage(null);
    setReviewError("");
    setUploadMessage("Foto dihapus. Silakan ambil ulang.");
  }

  const beginCountdown = useCallback(() => {
    if (state.slots.length >= 6) return;
    setCountdown(state.mode === "astro" ? 2 : 3);
  }, [state.slots.length, state.mode]);

  function togglePreviewPause() {
    if (!paused) {
      const video = videoRef.current;
      if (video?.videoWidth && video.videoHeight) {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext("2d")?.drawImage(video, 0, 0);
        setPausedFrame(canvas.toDataURL("image/jpeg", 0.85));
      }
      setPaused(true);
      setGestureMessage("👊 Preview dijeda — kepalkan lagi untuk lanjut");
    } else {
      setPausedFrame(null);
      setPaused(false);
      setGestureMessage("Preview dilanjutkan");
    }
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
      const latest = state.slots[state.slots.length - 1];
      if (latest) {
        state.toggleFavorite(latest.id);
        if (latest.serverPhotoId) {
          void fetch(`/api/photos/${latest.serverPhotoId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ favorite: !latest.favorite })
          }).catch(() => setUploadMessage("Favorit tersimpan lokal, sinkronisasi cloud gagal."));
        }
        setGestureMessage(latest.favorite ? "⭐ Favorit dihapus" : "👍 Foto ditandai favorit");
      } else {
        setGestureMessage("👍 Jempol — ambil foto terlebih dahulu");
      }
    } else if (gesture === "fist") {
      togglePreviewPause();
    }
  }, [state.filter, state.slots, state.set, state.toggleFavorite, beginCountdown, videoRef, paused]);

  const { gesture: currentGesture, status: gestureStatus } = useGestureControl(videoRef, handleGesture, state.slots.length < 6 && !reviewPhotoId);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      void capture();
      setCountdown(null);
      return;
    }
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, capture]);

  const filterClass = state.mode === "anti_silau" ? "brightness(.78) contrast(1.08) saturate(.92)" :
    state.filter === "Warm" || state.filter === "Hangat" ? "sepia(.25) saturate(1.12) brightness(1.03)" :
    state.filter === "Cool" || state.filter === "Sejuk" ? "hue-rotate(8deg) saturate(.9) brightness(1.02)" :
    state.filter === "Monokrom" ? "grayscale(1)" :
    state.filter === "Seimbang" ? "contrast(1.06) saturate(1.04)" : "none";
  const previewEnhancement = state.sharpening ? " contrast(1.08) saturate(1.06)" : "";
  const reviewPhoto = state.slots.find((slot) => slot.id === reviewPhotoId);
  const previewScale = digitalZoom ? state.zoom : 1;
  const rearUltraWideAvailable = facing === "environment" &&
    (availableLenses.includes("ultrawide") || ultrawideZoomSupported);

  async function changeCamera() {
    await switchCamera();
    state.setLens("wide");
    state.setZoom(1);
    setDigitalZoom(false);
    setCameraMessage("");
  }

  async function changeZoom(zoom: number) {
    setCameraMessage("");
    if (zoom === 0.5 || zoom === 1) {
      const lens: CameraLens = zoom === 0.5 ? "ultrawide" : "wide";
      const switched = await switchLens(lens);
      if (!switched) {
        if (zoom === 0.5 && ultrawideZoomSupported && await setZoom(0.5)) {
          state.setLens("ultrawide");
          state.setZoom(0.5);
          setDigitalZoom(false);
          setCameraMessage("Zoom Ultra Wide 0,5× perangkat aktif.");
          return;
        }
        setCameraMessage(lensError || (zoom === 0.5
          ? "Kamera belakang HP/browser tidak menyediakan Ultra Wide 0,5×."
          : "Kamera utama belakang tidak tersedia."));
        return;
      }
      state.setLens(lens);
      state.setZoom(zoom);
      setDigitalZoom(false);
      return;
    }

    if (zoom === 2 && availableLenses.includes("tele_2x")) {
      const switched = await switchLens("tele_2x");
      if (switched) {
        state.setLens("tele_2x");
        state.setZoom(zoom);
        setDigitalZoom(false);
        return;
      }
    }

    if (state.lens !== "wide") {
      const switched = await switchLens("wide");
      if (!switched) {
        setCameraMessage(lensError || "Kamera utama belakang tidak tersedia.");
        return;
      }
      state.setLens("wide");
    }
    const hardwareZoomApplied = await setZoom(zoom);
    state.setZoom(zoom);
    setDigitalZoom(!hardwareZoomApplied);
    if (!hardwareZoomApplied) setCameraMessage(`${zoom}× menggunakan zoom digital; kualitas foto dapat berkurang.`);
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
    }
  }

  async function changeMode(mode: typeof state.mode) {
    state.setMode(mode);
    setCameraMessage("");
    if (mode === "underwater") {
      setCameraMessage("UNDERWATER: mode hanya untuk perangkat tahan air IP67/IP68. Lock touch aktif.");
    } else if (mode === "anti_silau") {
      setCameraMessage("Anti-silau: ND preview aktif. Hindari melihat matahari langsung.");
    } else if (mode === "normal") {
      setCameraMessage("Mode Studio aktif.");
    }
    if (mode === "astro") {
      astroInitialized.current = true;
      const applied = await setAstroMode(true);
      setCameraMessage(applied
        ? "Astro aktif: exposure panjang didukung kamera."
        : "Astro aktif, tetapi kamera/browser tidak menyediakan kontrol exposure panjang.");
    } else {
      astroInitialized.current = false;
      await setAstroMode(false);
    }
  }

  async function toggleHdr() {
    const enabled = !state.hdr;
    state.set({ hdr: enabled });
    const nativeApplied = await setHdr(enabled);
    setCameraMessage(nativeApplied
      ? `HDR native ${enabled ? "aktif" : "dimatikan"}; hasil tetap natural.`
      : `HDR preview ${enabled ? "aktif" : "dimatikan"}; foto final tetap asli.`);
  }

  async function toggleStabilizer() {
    const enabled = !state.stabilizer;
    state.set({ stabilizer: enabled });
    if (!enabled) {
      await setStabilizer(false);
      previewStabilizer.setNativeSource(false);
      setCameraMessage("Stabilizer OFF.");
      return;
    }

    if (typeof window.DeviceOrientationEvent === "undefined") {
      previewStabilizer.setNativeSource(false);
      setCameraMessage("Stabilizer native tidak tersedia. Fallback preview memakai kompensasi gerak terbatas.");
      await setStabilizer(false).catch(() => false);
      return;
    }

    const orientationPermission = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof orientationPermission.requestPermission === "function") {
      try {
        const permission = await orientationPermission.requestPermission();
        if (permission !== "granted") {
          previewStabilizer.setNativeSource(false);
          setCameraMessage("Izin sensor orientasi ditolak; stabilizer preview tetap terbatas.");
          await setStabilizer(false).catch(() => false);
          return;
        }
      } catch {
        setCameraMessage("Izin sensor orientasi ditolak; stabilizer native dinonaktifkan.");
        previewStabilizer.setNativeSource(false);
        await setStabilizer(false).catch(() => false);
        return;
      }
    }

    const nativeSupported = await setStabilizer(true);
    previewStabilizer.setNativeSource(nativeSupported);
    setCameraMessage(nativeSupported
      ? "Stabilizer aktif native. Foto final tetap asli."
      : "Stabilizer preview aktif. Foto final tetap asli.");
  }

  return (
    <main className="mx-auto flex h-[100dvh] min-h-0 w-full max-w-lg flex-col overflow-hidden bg-black">
      <header className="z-20 grid shrink-0 grid-cols-3 gap-1.5 px-3 pb-2 pt-[max(8px,env(safe-area-inset-top))]">
        <span className="rounded-full bg-black/70 px-2 py-1.5 text-center text-[11px] font-bold text-lime">{resolution}</span>
        <span className="rounded-full bg-black/70 px-2 py-1.5 text-center text-[11px]">🔒 {state.ratio}</span>
        <span className="rounded-full bg-black/70 px-2 py-1.5 text-center text-[11px]">ISO {state.isoMode.toUpperCase()}</span>
        <button type="button" onClick={() => void toggleStabilizer()} className={`rounded-full px-2 py-1.5 text-center text-[11px] ${state.stabilizer ? "bg-lime text-ink" : "bg-black/70"}`}>STABIL {state.stabilizer ? "ON" : "OFF"}</button>
        <span className="rounded-full bg-black/70 px-2 py-1.5 text-center text-[11px]">LENSA {state.lens === "ultrawide" ? "0.5×" : state.lens === "tele_2x" ? "2×" : "1×"}</span>
        <span className="rounded-full bg-black/70 px-2 py-1.5 text-center text-[11px]">MODE {state.mode.toUpperCase()}</span>
        <span className="rounded-full bg-black/70 px-2 py-1.5 text-center text-[11px]">LAYAR {screenAspect}</span>
        <button type="button" onClick={() => void changeCamera()} className="rounded-full bg-lime px-2 py-1.5 text-[11px] font-bold text-ink" title="Ganti kamera depan/belakang">
          {facing === "environment" ? "Belakang ↻" : "Depan ↻"}
        </button>
        {profile ? (
          <button type="button" onClick={() => router.push("/profile")} className="truncate rounded-full border border-white/10 bg-black/70 px-2 py-1.5 text-[10px] text-lime">
            {profile.user.name} · {profile.user.role}
          </button>
        ) : (
          <button type="button" onClick={() => router.push("/login")} className="rounded-full border border-white/10 bg-black/70 px-2 py-1.5 text-[10px]">
            {profileError ? "MASUK" : "USER"}
          </button>
        )}
        {profile && <button type="button" onClick={() => void logout()} className="rounded-full border border-red-400/30 bg-black/70 px-2 py-1.5 text-[10px] text-red-300">KELUAR</button>}
      </header>

      <div
        className="relative min-h-0 flex-1 touch-none overflow-hidden bg-zinc-950"
        onTouchStart={(event) => {
          if (event.touches.length === 2) {
            const dx = event.touches[0].clientX - event.touches[1].clientX;
            const dy = event.touches[0].clientY - event.touches[1].clientY;
            pinchStartRef.current = { distance: Math.hypot(dx, dy), zoom: state.zoom };
          }
        }}
        onTouchMove={(event) => {
          if (event.touches.length !== 2 || !pinchStartRef.current) return;
          event.preventDefault();
          const now = Date.now();
          if (now - pinchLastMoveRef.current < 180) return;
          pinchLastMoveRef.current = now;
          const dx = event.touches[0].clientX - event.touches[1].clientX;
          const dy = event.touches[0].clientY - event.touches[1].clientY;
          const distance = Math.hypot(dx, dy);
          const ratio = distance / Math.max(pinchStartRef.current.distance, 1);
          const target = pinchStartRef.current.zoom * ratio;
          const zoom = target < 0.75 ? 0.5 : target < 1.5 ? 1 : target < 2.5 ? 2 : 3;
          if (zoom !== state.zoom && !pinchZoomInFlightRef.current) {
            pinchZoomInFlightRef.current = true;
            void changeZoom(zoom).finally(() => {
              pinchZoomInFlightRef.current = false;
            });
          }
        }}
        onTouchEnd={() => { pinchStartRef.current = null; }}
      >
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center text-sm text-zinc-300">
            <p>{error}</p>
            <button type="button" onClick={() => void start()} className="rounded-full bg-lime px-5 py-2 font-semibold text-ink">Izinkan / Coba Lagi</button>
            <p className="text-xs text-zinc-500">Gesture tangan aktif setelah kamera dan model deteksi selesai dimuat.</p>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              muted
              playsInline
              className={`h-full w-full object-cover transition-transform duration-100 ${pausedFrame ? "opacity-0" : ""}`}
              style={{
                filter: `${filterClass}${previewEnhancement}`,
                transform: `${state.mirror || facing === "user" ? "scaleX(-1) " : ""}scale(${previewScale}) translate(${previewStabilizer.offset.x}px, ${previewStabilizer.offset.y}px)`
              }}
            />
            {pausedFrame && (
              <img
                src={pausedFrame}
                alt="Pratinjau dijeda"
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  filter: `${filterClass}${previewEnhancement}`,
                  transform: `${state.mirror || facing === "user" ? "scaleX(-1) " : ""}translate(${previewStabilizer.offset.x}px, ${previewStabilizer.offset.y}px)`
                }}
              />
            )}
          </>
        )}
        <GuideFrame ratio={state.ratio} />
        {state.mode === "underwater" && (
          <div className="pointer-events-none absolute bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full border border-cyan-200 bg-cyan-900/80 px-4 py-2 text-sm font-bold text-white shadow-lg">UNDERWATER · IP67/IP68 SAJA</div>
        )}
        {focusPeaking.enabled && (
          <div
            className="pointer-events-none absolute inset-0 z-20 mix-blend-screen"
            style={{
              background: "repeating-linear-gradient(90deg, transparent 0 8px, rgba(255,0,0,.22) 9px 10px)",
              opacity: focusPeaking.intensity === "high" ? 0.9 : focusPeaking.intensity === "medium" ? 0.62 : 0.35
            }}
          />
        )}
        <button
          type="button"
          aria-label="Tap untuk fokus"
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            void tapToFocus((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
          }}
          className="absolute inset-0 z-30"
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] bg-[size:33.333%_33.333%]" />
        {faces.map((face, index) => (
          <div key={index} className="absolute rounded-lg border-2 border-lime/80" style={{ left: `${face.x * 100}%`, top: `${face.y * 100}%`, width: `${face.width * 100}%`, height: `${face.height * 100}%` }} />
        ))}
        <canvas ref={analysisCanvasRef} className="hidden" />

        {countdown !== null && <div className="absolute inset-0 flex items-center justify-center bg-black/30 text-8xl font-bold text-lime">{countdown}</div>}
        {paused && <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/20"><span className="rounded-full bg-black/70 px-5 py-2 text-sm text-lime">Preview Dijeda · 👊 untuk lanjut</span></div>}
        {gestureMessage && <div className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/75 px-3 py-2 text-xs">{gestureMessage}</div>}

        <div className="absolute left-3 top-14 glass rounded-xl px-3 py-2">
          <p className="text-xs text-zinc-400">WAJAH · Luminance · zona 80–180</p>
          <div className="mt-1 flex items-center gap-2"><span className="text-lg">{luminance.zone === "optimal" ? "●" : luminance.zone === "gelap" ? "◐" : "☀"}</span><strong>{luminance.value}</strong><span className="text-xs text-lime">{luminance.zone}</span></div>
          <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-zinc-700"><div className="h-full bg-lime" style={{ width: `${luminance.value / 255 * 100}%` }} /></div>
        </div>

        <div className="absolute right-3 top-14 flex flex-col items-end gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${blur.status === "FOKUS" ? "bg-lime text-ink" : "bg-red-500"}`}>{blur.status}</span>
          <span className="rounded-full bg-black/60 px-3 py-1 text-xs">ISO {state.isoMode.toUpperCase()} · {state.iso}</span>
          <span className={`rounded-full px-3 py-1 text-[10px] ${state.iso <= 800 ? "bg-cyan-400/90 text-ink" : state.iso <= 1600 ? "bg-amber-400/90 text-ink" : "bg-red-500/90 text-white"}`}>
            {state.iso <= 800 ? "NOISE RENDAH" : state.iso <= 1600 ? "NOISE WASPADA" : "NOISE TINGGI"}
          </span>
          {state.stabilizer && (
            <span className="rounded-full bg-lime/90 px-3 py-1 text-xs font-bold text-ink">
              STABIL · {previewStabilizer.source === "native" ? "NATIVE" : "PREVIEW"}
            </span>
          )}
        </div>
      </div>

      <div className="glass max-h-[43dvh] shrink-0 overflow-y-auto overscroll-contain px-3 py-2">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[11px]">
          <span className="font-semibold text-lime">GESTURE TANGAN</span>
          <span className={error || gestureStatus === "unavailable" ? "text-amber-300" : "text-zinc-300"}>
            {error ? "Izinkan kamera" : gestureStatus === "loading" ? "Memuat deteksi..." : gestureStatus === "unavailable" ? "Model gagal dimuat" : currentGesture ? "Gesture terdeteksi" : gestureStatus === "no-hand" ? "Tunjukkan tangan" : "Siap — tunjukkan tangan"}
          </span>
        </div>
        <p className="mt-1 text-center text-[10px] text-zinc-400">✋ Countdown & foto · ✌️ Filter preview · 👍 Favorit · 👊 Jeda / lanjut</p>
        {state.slots.length < 6 && (
          <div className="sticky top-0 z-30 mt-2 grid grid-cols-[52px_72px_52px] items-center justify-center gap-3 rounded-2xl bg-black/85 py-2 backdrop-blur">
            <button type="button" onClick={() => void changeCamera()} className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-lime/50 text-lg text-lime" aria-label="Ganti kamera">↻</button>
            <button type="button" onClick={() => void capture()} className="mx-auto grid h-16 w-16 place-items-center rounded-full border-[5px] border-white bg-lime shadow-[0_0_24px_rgba(200,255,74,.35)]" aria-label="Ambil foto">
              <span className="h-11 w-11 rounded-full border-2 border-ink/30" />
            </button>
            <button type="button" onClick={() => setGestureMessage("✋ Countdown · ✌️ Filter · 👍 Favorit · 👊 Jeda")} className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-white/10 text-lg" aria-label="Panduan gesture">✋</button>
          </div>
        )}
        <div className="flex items-center justify-between text-xs">
          <button onClick={() => void toggleHdr()} className={state.hdr ? "text-lime" : "text-zinc-400"}>HDR {state.hdr ? "ON" : "OFF"}</button>
          <button onClick={() => state.set({ fairPreview: !state.fairPreview })} className={state.fairPreview ? "text-lime" : "text-zinc-400"}>Fair Preview</button>
          <button onClick={() => state.set({ sharpening: !state.sharpening })} className={state.sharpening ? "text-lime" : "text-zinc-400"}>Sharpening</button>
          <button onClick={() => focusPeaking.setEnabled(!focusPeaking.enabled)} className={focusPeaking.enabled ? "text-lime" : "text-zinc-400"}>Peaking</button>
          <button onClick={() => void toggleStabilizer()} className={state.stabilizer ? "text-lime" : "text-zinc-400"}>Stabilizer {state.stabilizer ? "ON" : "OFF"}</button>
        </div>
        {state.fairPreview && (
          <div className="mt-2 flex gap-1">
            {["Natural", "Seimbang", "Hangat", "Sejuk"].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => state.set({ filter: preset })}
                className={`flex-1 rounded-lg border px-1 py-1.5 text-[9px] ${state.filter === preset ? "border-lime text-lime" : "border-white/10 text-zinc-400"}`}
              >
                {preset}
              </button>
            ))}
          </div>
        )}
        {focusPeaking.enabled && (
          <div className="mt-2 flex items-center justify-between text-[10px] text-zinc-400">
            <span>Peaking</span>
            {(["low", "medium", "high"] as const).map((level) => (
              <button key={level} type="button" onClick={() => focusPeaking.setIntensity(level)} className={focusPeaking.intensity === level ? "text-lime" : ""}>{level}</button>
            ))}
          </div>
        )}

        <div className="mt-2 grid grid-cols-4 gap-1">
          {([
            ["normal", "Studio"],
            ["underwater", "Bawah air"],
            ["anti_silau", "Anti-silau"],
            ["astro", "Astro"]
          ] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => void changeMode(mode)}
              className={`rounded-lg border px-1 py-2 text-[10px] ${state.mode === mode ? "border-lime bg-lime/10 text-lime" : "border-white/10 text-zinc-300"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1">
          <label className="text-xs text-zinc-400" title="Zona wajah optimal 80–180">Exposure · 80–180</label>
          <input type="range" min="0" max="255" value={state.exposure} onChange={(event) => {
            const exposure = Number(event.target.value);
            state.setExposure(exposure);
            void setIsoAndExposure(state.iso, exposure);
          }} className="accent-lime" />
          <button type="button" onClick={() => {
            const nextMode = state.isoMode === "auto" ? "manual" : "auto";
            state.setIsoMode(nextMode);
            if (nextMode === "auto") {
              const autoIso = luminance.zone === "gelap" ? 1600 : luminance.value < 180 ? 400 : 200;
              state.setIso(Math.max(100, Math.min(3200, autoIso)));
            }
          }} className={`text-left text-xs ${state.isoMode === "manual" ? "text-lime" : "text-zinc-400"}`}>
            ISO · {state.isoMode}
          </button>
          <input type="range" min="100" max="3200" step="100" value={state.iso} onChange={(event) => {
            const iso = Number(event.target.value);
            state.setIso(iso);
            state.setIsoMode("manual");
            void setIsoAndExposure(iso, state.exposure);
          }} className="accent-lime" />
          <label className="text-xs text-zinc-400">Fokus</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={manualFocus}
            onChange={(event) => {
              const value = Number(event.target.value);
              setManualFocusValue(value);
              void setManualFocus(value);
            }}
            className="accent-lime"
          />
        </div>

        <div className="mt-2 flex items-center justify-between">
          <div className="flex gap-1">
            {[0.5, 1, 2, 3].map((zoom) => (
              <button
                type="button"
                key={zoom}
                onClick={() => void changeZoom(zoom)}
                title={zoom === 0.5 && facing === "environment"
                  ? "Lensa Ultra Wide kamera belakang"
                  : zoom === 0.5 && !rearUltraWideAvailable
                    ? "Lensa Ultra Wide belakang tidak tersedia pada perangkat ini"
                  : zoom === 2 && availableLenses.includes("tele_2x") ? "Lensa telefoto 2×" : `${zoom}×`}
                className={`h-9 w-12 rounded-full text-xs ${state.zoom === zoom ? "bg-lime font-bold text-ink" : "border border-white/10"} ${zoom === 0.5 && facing === "environment" && !rearUltraWideAvailable ? "text-zinc-500" : ""}`}
              >
                {zoom}×
              </button>
            ))}
          </div>
          <div className="text-xs text-zinc-400">{state.slots.length}/6</div>
        </div>
        {(cameraMessage || lensError || state.mode === "astro") && (
          <p className="mt-1 text-center text-[10px] text-amber-200">
            {cameraMessage || lensError || "Astro: gunakan tripod; kontrol exposure bergantung pada kamera dan browser."}
          </p>
        )}

        <div className="mt-2 grid grid-cols-6 gap-1">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className={`relative h-10 overflow-hidden rounded-lg border ${state.slots[index] ? "border-lime" : "border-white/10"}`}>
              {state.slots[index] && (state.slots[index].dataUrl || slotImages[state.slots[index].id]) && (
                <img src={state.slots[index].dataUrl || slotImages[state.slots[index].id]} alt="" className="h-full w-full object-cover" />
              )}
              {state.slots[index]?.favorite && <span className="absolute -mt-10 ml-1 text-xs">⭐</span>}
              {state.slots[index] && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Hapus foto slot ${index + 1}?`)) state.removeSlot(state.slots[index].id);
                  }}
                  className="absolute right-0 top-0 rounded-bl-lg bg-black/75 px-1 text-[9px] text-red-300"
                  aria-label={`Hapus slot ${index + 1}`}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>

        {state.slots.length >= 6 ? (
          <div className="mt-2 flex items-center justify-between gap-2"><span className="text-xs text-amber-300">Slot penuh · gesture capture diabaikan</span><button onClick={state.resetSlots} className="rounded-full border border-lime px-4 py-2 text-sm text-lime">Sesi Baru</button></div>
        ) : (
          <div className="mt-2 flex items-center justify-center gap-5">
            <button type="button" onClick={() => void changeCamera()} className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-lime/70 bg-lime/10 text-lime" aria-label="Ganti kamera depan atau belakang" title="Ganti kamera depan/belakang">
              <span className="text-2xl leading-none">↻</span>
              <span className="mt-1 text-[8px] font-bold leading-none">KAMERA</span>
            </button>
            <button
              type="button"
              disabled={state.slots.length >= 6}
              onClick={() => void capture()}
              onPointerDown={() => {
                focusHoldRef.current = window.setTimeout(() => setGestureMessage("Focus lock aktif"), 700);
              }}
              onPointerUp={() => {
                if (focusHoldRef.current) window.clearTimeout(focusHoldRef.current);
              }}
              className="grid h-16 w-16 place-items-center rounded-full border-[5px] border-white bg-lime shadow-[0_0_24px_rgba(200,255,74,.35)] disabled:opacity-40"
              aria-label="Ambil foto"
              title="Tahan untuk focus lock"
            >
              <span className="h-11 w-11 rounded-full border-2 border-ink/30" />
            </button>
            <button type="button" onClick={() => setGestureMessage("✋ Tangan terbuka = 3 detik • ✌ Filter • 👍 Favorit • 👊 Jeda")} className="flex h-14 w-14 flex-col items-center justify-center rounded-full border border-white/10 text-zinc-300" aria-label="Panduan gesture">
              <span className="text-xl">✋</span>
              <span className="mt-1 text-[8px]">GESTURE</span>
            </button>
          </div>
        )}
        {uploadMessage && <p className="mt-1 text-center text-[10px] text-zinc-400">{uploadMessage}</p>}
      </div>
      <BottomNav fixed={false} />
      {reviewPhoto && (
        <div className="fixed inset-0 z-50 flex flex-col justify-center bg-black/95 p-4">
          <div className="mx-auto flex w-full max-w-lg flex-col">
            <p className="text-center text-sm font-semibold">Pratinjau foto</p>
            {reviewImage && <img src={reviewImage} alt="Pratinjau hasil foto" className="mt-3 max-h-[68dvh] w-full rounded-2xl object-contain" />}
            <p className="mt-2 text-center text-xs text-zinc-400">{reviewPhoto.timestamp}</p>
            {reviewError && <p role="alert" className="mt-2 text-center text-xs text-red-300">{reviewError}</p>}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => void retakePhoto()} className="rounded-xl border border-white/20 py-3 font-semibold text-white">Foto Ulang</button>
              <button type="button" onClick={() => { setReviewPhotoId(null); setReviewImage(null); }} className="rounded-xl bg-lime py-3 font-bold text-ink">Gunakan Foto</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
