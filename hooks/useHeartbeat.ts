"use client";
import { useEffect } from "react";

export function useHeartbeat() {
  useEffect(() => {
    const timer = window.setInterval(() => fetch("/api/heartbeat", { method: "POST" }), 15000);
    return () => window.clearInterval(timer);
  }, []);
}
