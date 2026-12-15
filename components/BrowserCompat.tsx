"use client";

import { useEffect } from "react";

export default function BrowserCompat() {
  useEffect(() => {
    if (!Array.prototype.at) {
      Object.defineProperty(Array.prototype, "at", {
        configurable: true,
        writable: true,
        value: function at(index: number) {
          const length = this.length;
          const normalized = index >= 0 ? index : length + index;
          return normalized >= 0 && normalized < length ? this[normalized] : undefined;
        }
      });
    }

    if (!globalThis.crypto?.randomUUID) {
      const cryptoObject = globalThis.crypto as Crypto & { randomUUID?: () => `${string}-${string}-${string}-${string}-${string}` };
      if (cryptoObject) {
        Object.defineProperty(cryptoObject, "randomUUID", { configurable: true, value: (() => {
          const bytes = new Uint8Array(16);
          if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
          else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
          bytes[6] = (bytes[6] & 0x0f) | 0x40;
          bytes[8] = (bytes[8] & 0x3f) | 0x80;
          const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
          return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}` as `${string}-${string}-${string}-${string}-${string}`;
        }) as () => `${string}-${string}-${string}-${string}-${string}` });
      }
    }

    const updateViewport = () => {
      const dpr = typeof window.devicePixelRatio === "number" && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;
      document.documentElement.style.setProperty("--dpr", String(dpr));
      const orientation = typeof window.screen?.orientation?.type === "string"
        ? window.screen.orientation.type
        : window.innerHeight > window.innerWidth ? "portrait" : "landscape";
      document.documentElement.dataset.orientation = orientation;
    };

    updateViewport();
    window.addEventListener("resize", updateViewport);
    window.addEventListener("orientationchange", updateViewport);
    return () => {
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("orientationchange", updateViewport);
    };
  }, []);

  return null;
}
