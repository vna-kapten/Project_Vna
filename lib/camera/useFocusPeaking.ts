"use client";
import { useState } from "react";

export function useFocusPeaking() {
  const [enabled, setEnabled] = useState(false);
  const [intensity, setIntensity] = useState<"low" | "medium" | "high">("medium");
  return { enabled, setEnabled, intensity, setIntensity };
}
