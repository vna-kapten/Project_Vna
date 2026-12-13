"use client";

import { useEffect, useRef, useState } from "react";

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [resolution, setResolution] = useState("HD");
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [zoomCapability, setZoomCapability] = useState<{ min: number; max: number } | null>(null);

  async function start(nextFacing: "environment" | "user" = facing) {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Browser tidak mendukung akses kamera.");
      return;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { exact: nextFacing },
          width: { ideal: 3840 },
          height: { ideal: 2160 }
        }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings();
      setResolution(settings?.width && settings.width >= 3840 ? "4K" : "HD");
      setFacing(nextFacing);
      const capabilities = track && "getCapabilities" in track
        ? (track as MediaStreamTrack & { getCapabilities: () => MediaTrackCapabilities }).getCapabilities()
        : null;
      const zoom = (capabilities as MediaTrackCapabilities & { zoom?: { min: number; max: number } })?.zoom;
      setZoomCapability(zoom ? { min: zoom.min, max: zoom.max } : null);
      setError("");
    } catch {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: nextFacing }, width: { ideal: 3840 }, height: { ideal: 2160 } }
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const track = stream.getVideoTracks()[0];
        setFacing(nextFacing);
        setResolution(track?.getSettings().width && track.getSettings().width! >= 3840 ? "4K" : "HD");
        setError("");
      } catch {
        setError("Izin kamera ditolak, kamera tidak tersedia, atau arah kamera ini tidak didukung.");
      }
    }
  }

  async function switchCamera() {
    await start(facing === "environment" ? "user" : "environment");
  }

  async function setZoom(zoom: number) {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !("applyConstraints" in track)) return false;
    if (!zoomCapability) return false;
    const safeZoom = Math.min(Math.max(zoom, zoomCapability.min), zoomCapability.max);
    await track.applyConstraints({ advanced: [{ zoom: safeZoom } as MediaTrackConstraintSet] });
    return true;
  }

  useEffect(() => {
    start();
    return () => streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  return { videoRef, streamRef, error, resolution, facing, zoomCapability, start, switchCamera, setZoom };
}
