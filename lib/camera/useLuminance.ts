"use client";
import { useCallback, useState } from "react";

export function useLuminance() {
  const [value, setValue] = useState(128);
  const [zone, setZone] = useState<"gelap" | "optimal" | "terang">("optimal");
  const detect = useCallback((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let total = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 40) {
      total += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      count++;
    }
    const luminance = Math.round(total / Math.max(count, 1));
    setValue(luminance);
    setZone(luminance < 80 ? "gelap" : luminance <= 180 ? "optimal" : "terang");
  }, []);
  return { value, zone, detect };
}
