"use client";

import { useEffect, useRef, useState } from "react";

export type CameraLens = "ultrawide" | "wide" | "tele_2x";

type ExtendedCameraCapabilities = MediaTrackCapabilities & {
  zoom?: { min: number; max: number };
  exposureTime?: { min: number; max: number };
  exposureMode?: string[];
  focusMode?: string[];
  focusDistance?: { min: number; max: number; step: number };
  iso?: { min: number; max: number; step: number };
  exposureCompensation?: { min: number; max: number; step: number };
};

function getCapabilities(track: MediaStreamTrack): ExtendedCameraCapabilities | null {
  if (!("getCapabilities" in track)) return null;
  return (track as MediaStreamTrack & { getCapabilities: () => ExtendedCameraCapabilities }).getCapabilities();
}

function classifyLens(label: string): CameraLens | null {
  if (/ultra[\s_-]?wide|wide[\s_-]?angle|0[.,]5\s*x|0[.,]5x/i.test(label)) return "ultrawide";
  if (/telephoto|\btele\b|2\s*x|2x/i.test(label)) return "tele_2x";
  if (/\bwide\b|\bmain\b|\brear\b|\bback\b|environment/i.test(label)) return "wide";
  return null;
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startInFlightRef = useRef(false);
  const lensRequestRef = useRef(0);
  const zoomRequestRef = useRef(0);
  const mountedRef = useRef(true);
  const trackEndedRef = useRef<(() => void) | null>(null);
  const cameraDevicesRef = useRef(new Map<"environment" | "user", Map<CameraLens, string>>());
  const [error, setError] = useState("");
  const [resolution, setResolution] = useState("HD");
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [zoomCapability, setZoomCapability] = useState<{ min: number; max: number } | null>(null);
  const [ultrawideZoomSupported, setUltrawideZoomSupported] = useState(false);
  const [availableLenses, setAvailableLenses] = useState<CameraLens[]>([]);
  const [lensError, setLensError] = useState("");

  async function updateLensDevices(track: MediaStreamTrack, nextFacing: "environment" | "user") {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const lensDevices = new Map<CameraLens, string>();
    let activeLens: CameraLens | null = null;
    const activeDeviceId = track.getSettings().deviceId;

    for (const device of devices) {
      if (device.kind !== "videoinput" || !device.deviceId) continue;
      const isFrontCamera = /front|user|facetime/i.test(device.label);
      const isRearCamera = /rear|back|environment/i.test(device.label);
      if (nextFacing === "user" && isRearCamera) continue;
      if (nextFacing === "environment" && isFrontCamera) continue;
      const lens = classifyLens(device.label);
      if (!lens) continue;
      if (lens === "ultrawide" && nextFacing === "environment" && isFrontCamera) continue;
      if (lens === "ultrawide" && nextFacing === "user" && isRearCamera) continue;
      if (!lensDevices.has(lens) || device.deviceId === activeDeviceId) {
        lensDevices.set(lens, device.deviceId);
      }
      if (device.deviceId === activeDeviceId) activeLens = lens;
    }

    if (activeDeviceId && (!activeLens || activeLens === "wide") && !lensDevices.has("wide")) {
      lensDevices.set("wide", activeDeviceId);
    }
    if (!lensDevices.size && activeDeviceId) lensDevices.set("wide", activeDeviceId);

    cameraDevicesRef.current.set(nextFacing, lensDevices);
    setAvailableLenses(Array.from(lensDevices.keys()));
  }

  async function start(nextFacing: "environment" | "user" = facing, deviceId?: string) {
    if (startInFlightRef.current) return false;
    startInFlightRef.current = true;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Browser tidak mendukung akses kamera.");
      startInFlightRef.current = false;
      return false;
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    const videoConstraints: MediaTrackConstraints = {
      ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { exact: nextFacing } }),
      width: { ideal: 3840 },
      height: { ideal: 2160 }
    };

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: videoConstraints });
    } catch (cause) {
      if (deviceId) {
        setError("Lensa yang dipilih tidak dapat dibuka oleh browser.");
        startInFlightRef.current = false;
        return false;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: nextFacing }, width: { ideal: 3840 }, height: { ideal: 2160 } }
        });
      } catch (fallbackCause) {
        const denied = fallbackCause instanceof DOMException && ["NotAllowedError", "SecurityError", "PermissionDeniedError"].includes(fallbackCause.name);
        const unavailable = fallbackCause instanceof DOMException && ["NotFoundError", "OverconstrainedError", "DevicesNotFoundError"].includes(fallbackCause.name);
        setError(denied
          ? "Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser."
          : unavailable
            ? "Perangkat kamera tidak tersedia atau arah kamera tidak didukung."
            : "Kamera tidak dapat dibuka. Tutup aplikasi lain yang memakai kamera lalu coba lagi.");
        console.warn("Camera start failed.", { cause, fallbackCause });
        startInFlightRef.current = false;
        return false;
      }
    }

    if (!mountedRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      startInFlightRef.current = false;
      return false;
    }
    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      try {
        await videoRef.current.play();
      } catch {
        setError("Kamera terbuka, tetapi pratinjau tidak dapat diputar. Coba izinkan kamera lalu muat ulang.");
        stream.getTracks().forEach((track) => track.stop());
        startInFlightRef.current = false;
        return false;
      }
    }

    const track = stream.getVideoTracks()[0];
    const settings = track?.getSettings();
    setResolution(settings?.width && settings.width >= 3840 ? "4K" : "HD");
    setFacing(nextFacing);
    const zoom = track ? getCapabilities(track)?.zoom : undefined;
    setZoomCapability(zoom ? { min: zoom.min, max: zoom.max } : null);
    setUltrawideZoomSupported(Boolean(nextFacing === "environment" && zoom && zoom.min <= 0.5));
    setLensError("");
    setError("");

    if (track) {
      try {
        await track.applyConstraints({
          advanced: [{ focusMode: "continuous", exposureMode: "continuous" } as MediaTrackConstraintSet]
        });
      } catch {
        // Device-native controls are optional; manual UI remains available.
      }
      if (trackEndedRef.current) track.removeEventListener("ended", trackEndedRef.current);
      trackEndedRef.current = () => {
        if (!mountedRef.current) return;
        setError("Sumber kamera terputus. Pilih kamera lagi atau muat ulang izin.");
        streamRef.current = null;
      };
      track.addEventListener("ended", trackEndedRef.current, { once: true });
      try {
        await updateLensDevices(track, nextFacing);
      } catch (cause) {
        console.error("Could not inspect available camera lenses.", cause);
        setAvailableLenses(nextFacing === "environment" ? ["wide"] : []);
        if (nextFacing === "environment" && settings?.deviceId) {
          cameraDevicesRef.current.set("environment", new Map([["wide", settings.deviceId]]));
        } else if (nextFacing === "user" && settings?.deviceId) {
          cameraDevicesRef.current.set("user", new Map([["wide", settings.deviceId]]));
        }
      }
    }
    startInFlightRef.current = false;
    return true;
  }

  async function switchCamera() {
    lensRequestRef.current += 1;
    await start(facing === "environment" ? "user" : "environment");
  }

  async function switchLens(lens: CameraLens) {
    const requestId = ++lensRequestRef.current;
    const isLatest = () => lensRequestRef.current === requestId;
    const targetFacing = lens === "ultrawide" ? "environment" : facing;
    if (targetFacing !== facing) {
      const opened = await start(targetFacing);
      if (!isLatest()) return false;
      if (!opened) {
        setLensError("Kamera belakang tidak dapat dibuka.");
        return false;
      }
    }

    const deviceId = cameraDevicesRef.current.get(targetFacing)?.get(lens);
    if (!deviceId) {
      if (lens === "ultrawide" && targetFacing === "environment") {
        const track = streamRef.current?.getVideoTracks()[0];
        const zoom = track ? getCapabilities(track)?.zoom : undefined;
        if (track && zoom && zoom.min <= 0.5) {
          if (!isLatest()) return false;
          try {
            await track.applyConstraints({ advanced: [{ zoom: 0.5 } as MediaTrackConstraintSet] });
            setLensError("");
            return true;
          } catch {
            setLensError("Kamera belakang tidak menerima zoom 0,5× dari browser.");
            return false;
          }
        }
      }
      setLensError(lens === "ultrawide"
        ? "Lensa Ultra Wide 0,5× kamera belakang tidak tersedia melalui browser di perangkat ini."
        : lens === "tele_2x"
          ? "Lensa telefoto 2× tidak tersedia melalui browser di perangkat ini."
          : "Lensa utama tidak tersedia pada kamera ini.");
      return false;
    }
    const activeDeviceId = streamRef.current?.getVideoTracks()[0]?.getSettings().deviceId;
    if (activeDeviceId === deviceId) {
      setLensError("");
      return true;
    }
    const switched = await start(targetFacing, deviceId);
    if (!isLatest()) return false;
    if (!switched) await start(targetFacing);
    return switched;
  }

  async function setZoom(zoom: number) {
    const requestId = ++zoomRequestRef.current;
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return false;
    const liveZoom = getCapabilities(track)?.zoom;
    if (!liveZoom || zoom < liveZoom.min || zoom > liveZoom.max) return false;
    try {
      await track.applyConstraints({ advanced: [{ zoom } as MediaTrackConstraintSet] });
      return zoomRequestRef.current === requestId;
    } catch {
      return false;
    }
  }

  async function setManualFocus(distance: number) {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return false;
    const capabilities = getCapabilities(track);
    if (!capabilities?.focusMode?.includes("manual")) return false;
    try {
      await track.applyConstraints({
        advanced: [
          { focusMode: "manual", pointsOfInterest: [{ x: 0.5, y: 0.5 }] } as MediaTrackConstraintSet,
          { focusDistance: distance } as MediaTrackConstraintSet
        ]
      });
      return true;
    } catch {
      return false;
    }
  }

  async function tapToFocus(x = 0.5, y = 0.5) {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return false;
    try {
      await track.applyConstraints({
        advanced: [{ pointsOfInterest: [{ x, y }] } as MediaTrackConstraintSet]
      });
      return true;
    } catch {
      return false;
    }
  }

  async function setIsoAndExposure(iso: number, exposure: number) {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return false;
    const capabilities = getCapabilities(track);
    const advanced: MediaTrackConstraintSet & {
      iso?: number;
      exposureCompensation?: number;
      exposureMode?: string;
    } = {};
    if (capabilities?.iso) {
      advanced.iso = Math.max(capabilities.iso.min, Math.min(capabilities.iso.max, iso));
      advanced.exposureMode = "manual";
    }
    if (capabilities?.exposureCompensation) {
      const normalized = (exposure - 127.5) / 127.5;
      advanced.exposureCompensation = Math.max(
        capabilities.exposureCompensation.min,
        Math.min(capabilities.exposureCompensation.max, normalized * 2)
      );
    }
    if (!advanced.iso && advanced.exposureCompensation === undefined) return false;
    try {
      await track.applyConstraints({ advanced: [advanced as MediaTrackConstraintSet] });
      return true;
    } catch {
      return false;
    }
  }

  async function setStabilizer(enabled: boolean) {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return false;
    const advanced = enabled
      ? { stabilizationMode: "on", videoStabilizationMode: "on" }
      : { stabilizationMode: "off", videoStabilizationMode: "off" };
    try {
      await track.applyConstraints({ advanced: [advanced as MediaTrackConstraintSet] });
      return true;
    } catch {
      return false;
    }
  }

  async function setHdr(enabled: boolean) {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return false;
    try {
      await track.applyConstraints({
        advanced: [{ videoStabilizationMode: enabled ? "on" : "off" } as MediaTrackConstraintSet]
      });
      return true;
    } catch {
      return false;
    }
  }

  async function setAstroMode(enabled: boolean) {
    const track = streamRef.current?.getVideoTracks()[0];
    const capabilities = track ? getCapabilities(track) : null;
    if (!track || !capabilities?.exposureTime) return false;

    const advanced: MediaTrackConstraintSet & { exposureMode?: string; exposureTime?: number } = {};
    if (enabled) {
      if (capabilities.exposureMode?.includes("manual")) advanced.exposureMode = "manual";
      advanced.exposureTime = capabilities.exposureTime.max;
    } else if (capabilities.exposureMode?.includes("continuous")) {
      advanced.exposureMode = "continuous";
    } else {
      return false;
    }

    try {
      await track.applyConstraints({ advanced: [advanced as MediaTrackConstraintSet] });
      return true;
    } catch {
      return false;
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    void start();
    return () => {
      mountedRef.current = false;
      const stream = streamRef.current;
      stream?.getTracks().forEach((track) => {
        if (trackEndedRef.current) track.removeEventListener("ended", trackEndedRef.current);
        track.stop();
      });
      streamRef.current = null;
      trackEndedRef.current = null;
    };
  }, []);

  return {
    videoRef,
    streamRef,
    error,
    resolution,
    facing,
    zoomCapability,
    ultrawideZoomSupported,
    availableLenses,
    lensError,
    start,
    switchCamera,
    switchLens,
    setZoom,
    setManualFocus,
    tapToFocus,
    setStabilizer,
    setHdr,
    setIsoAndExposure,
    setAstroMode
  };
}
