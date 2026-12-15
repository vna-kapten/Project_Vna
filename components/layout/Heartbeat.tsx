"use client";

import { useHeartbeat } from "@/hooks/useHeartbeat";

export default function Heartbeat() {
  useHeartbeat();
  return null;
}
