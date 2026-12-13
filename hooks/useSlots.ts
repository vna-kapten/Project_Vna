"use client";
import { useCameraStore } from "@/lib/store";

export function useSlots() {
  const state = useCameraStore();
  return { count: state.slots.length, slots: state.slots, full: state.slots.length >= 6, reset: state.resetSlots };
}
