"use client";
import { useCallback, useState } from "react";

export function useLuminance() {
  const [value, setValue] = useState(128);
  const [zone, setZone] = useState<"gelap" | "optimal" | "terang">("optimal");
  const detect = useCallback((canvas: HTMLCanvasElement, faces: { x: number; y: number; width: number; height: number }[] = []) => {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let total = 0;
    let count = 0;
    const largest = faces[0];
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        if (largest) {
          const inFace = x >= largest.x * canvas.width &&
            x <= (largest.x + largest.width) * canvas.width &&
            y >= largest.y * canvas.height &&
            y <= (largest.y + largest.height) * canvas.height;
          if (!inFace) continue;
        }
        const i = (y * canvas.width + x) * 4;
        total += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        count++;
      }
    }
    const luminance = Math.round(total / Math.max(count, 1));
    setValue(luminance);
    setZone(luminance < 80 ? "gelap" : luminance <= 180 ? "optimal" : "terang");
  }, []);
  return { value, zone, detect };
}
