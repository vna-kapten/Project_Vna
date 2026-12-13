"use client";
import { useEffect, useState } from "react";

export function useSession() {
  const [expiresAt, setExpiresAt] = useState(Date.now() + 7200 * 1000);
  useEffect(() => {
    const timer = window.setInterval(() => setExpiresAt((value) => value), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return { expiresAt };
}
