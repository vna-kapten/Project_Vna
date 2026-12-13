"use client";
import { useState } from "react";

export function useStarDetection() {
  const [stars, setStars] = useState(0);
  function detect(canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let bright = 0;
    for (let i = 0; i < data.length; i += 16) {
      if (data[i] > 210 && data[i + 1] > 210 && data[i + 2] > 210) bright++;
    }
    setStars(bright);
  }
  return { stars, detect };
}
