"use client";
import { useState } from "react";

export function useSkinTone() {
  const [preset, setPreset] = useState("Natural");
  const presets = ["Natural", "Seimbang", "Hangat", "Sejuk"];
  return { preset, setPreset, presets };
}
