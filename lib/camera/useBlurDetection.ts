"use client";

import { useCallback, useState } from "react";

export function useBlurDetection() {
  const [status, setStatus] = useState<"FOKUS" | "BLUR">("FOKUS");

  const detect = useCallback((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const { width, height } = canvas;
    const pixels = context.getImageData(0, 0, width, height).data;
    let previous = 0;
    let sum = 0;
    let count = 0;
    for (let i = 4; i < pixels.length; i += 4) {
      const gray = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
      sum += Math.abs(gray - previous);
      previous = gray;
      count++;
    }
    setStatus(sum / count > 18 ? "FOKUS" : "BLUR");
  }, []);

  return { status, detect };
}
