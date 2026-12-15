"use client";

import { useEffect, useRef, useState } from "react";

type StabilizerSource = "native" | "preview";

export function usePreviewStabilizer(enabled: boolean) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [source, setSource] = useState<StabilizerSource>("preview");
  const baseline = useRef<{ beta: number; gamma: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      baseline.current = null;
      setOffset({ x: 0, y: 0 });
      setSource("preview");
      return;
    }

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      if (!baseline.current) {
        baseline.current = { beta: event.beta, gamma: event.gamma };
        return;
      }
      const betaDelta = event.beta - baseline.current.beta;
      const gammaDelta = event.gamma - baseline.current.gamma;
      setOffset({
        x: Math.max(-8, Math.min(8, gammaDelta * -0.35)),
        y: Math.max(-8, Math.min(8, betaDelta * -0.35))
      });
    };

    window.addEventListener("deviceorientation", handleOrientation);
    return () => window.removeEventListener("deviceorientation", handleOrientation);
  }, [enabled]);

  function setNativeSource(nativeSupported: boolean) {
    setSource(nativeSupported ? "native" : "preview");
  }

  return { offset, source, setNativeSource };
}
