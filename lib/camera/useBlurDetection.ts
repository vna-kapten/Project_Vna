"use client";

import { useCallback, useState } from "react";

export function useBlurDetection() {
  const [status, setStatus] = useState<"FOKUS" | "BLUR">("FOKUS");

  const detect = useCallback((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const { width, height } = canvas;
    const pixels = context.getImageData(0, 0, width, height).data;
    let laplacian = 0;
    let sum = 0;
    let count = 0;
    const gray = new Float32Array(width * height);
    for (let i = 0; i < gray.length; i += 1) {
      const pixel = i * 4;
      gray[i] = pixels[pixel] * 0.299 + pixels[pixel + 1] * 0.587 + pixels[pixel + 2] * 0.114;
    }
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const center = y * width + x;
        laplacian = Math.abs(4 * gray[center] - gray[center - 1] - gray[center + 1] - gray[center - width] - gray[center + width]);
        sum += laplacian;
        count += 1;
      }
    }
    setStatus(sum / count > 18 ? "FOKUS" : "BLUR");
  }, []);

  return { status, detect };
}
