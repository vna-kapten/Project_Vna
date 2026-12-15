"use client";
import { useEffect } from "react";

export function useHeartbeat() {
  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetch("/api/heartbeat", { method: "POST" }).catch(() => undefined);
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);
}
