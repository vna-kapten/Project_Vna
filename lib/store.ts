"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type PhotoSlot = { id: string; dataUrl: string; timestamp: string; filter: string };

type CameraState = {
  ratio: "4:5" | "16:9";
  mode: "normal" | "underwater" | "anti_silau" | "astro";
  lens: "ultrawide" | "wide" | "tele_2x";
  iso: number;
  exposure: number;
  zoom: number;
  hdr: boolean;
  mirror: boolean;
  fairPreview: boolean;
  sharpening: boolean;
  filter: string;
  slots: PhotoSlot[];
  setRatio: (ratio: "4:5" | "16:9") => void;
  setMode: (mode: CameraState["mode"]) => void;
  setLens: (lens: CameraState["lens"]) => void;
  setIso: (iso: number) => void;
  setExposure: (exposure: number) => void;
  setZoom: (zoom: number) => void;
  set: (patch: Partial<CameraState>) => void;
  addSlot: (photo: PhotoSlot) => void;
  removeSlot: (id: string) => void;
  resetSlots: () => void;
};

export const useCameraStore = create<CameraState>()(
  persist(
    (set, get) => ({
      ratio: "4:5", mode: "normal", lens: "wide", iso: 400, exposure: 130,
      zoom: 1, hdr: false, mirror: false, fairPreview: false, sharpening: false,
      filter: "Natural", slots: [],
      setRatio: (ratio) => set({ ratio }),
      setMode: (mode) => set({ mode }),
      setLens: (lens) => set({ lens }),
      setIso: (iso) => set({ iso }),
      setExposure: (exposure) => set({ exposure }),
      setZoom: (zoom) => set({ zoom }),
      set: (patch) => set(patch),
      addSlot: (photo) => set({ slots: get().slots.length < 6 ? [...get().slots, photo] : get().slots }),
      removeSlot: (id) => set({ slots: get().slots.filter((slot) => slot.id !== id) }),
      resetSlots: () => set({ slots: [] })
    }),
    { name: "smart-lens-state", partialize: (state) => ({ ratio: state.ratio, mode: state.mode, lens: state.lens, slots: state.slots }) }
  )
);
