"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { deleteLocalPhoto } from "@/lib/photo-storage";

export type PhotoSlot = { id: string; dataUrl: string; timestamp: string; filter: string; favorite?: boolean; serverPhotoId?: string };

type CameraState = {
  ratio: "4:5" | "16:9";
  ratioLocked: boolean;
  mode: "normal" | "underwater" | "anti_silau" | "astro";
  lens: "ultrawide" | "wide" | "tele_2x";
  iso: number;
  isoMode: "auto" | "manual";
  exposure: number;
  zoom: number;
  hdr: boolean;
  mirror: boolean;
  fairPreview: boolean;
  sharpening: boolean;
  stabilizer: boolean;
  filter: string;
  slots: PhotoSlot[];
  photoSessionId: string | null;
  setRatio: (ratio: "4:5" | "16:9") => void;
  lockRatio: () => void;
  unlockRatio: () => void;
  setMode: (mode: CameraState["mode"]) => void;
  setLens: (lens: CameraState["lens"]) => void;
  setIso: (iso: number) => void;
  setIsoMode: (mode: "auto" | "manual") => void;
  setExposure: (exposure: number) => void;
  setZoom: (zoom: number) => void;
  setPhotoSessionId: (id: string | null) => void;
  set: (patch: Partial<CameraState>) => void;
  addSlot: (photo: PhotoSlot) => void;
  removeSlot: (id: string) => void;
  toggleFavorite: (id: string) => void;
  setServerPhotoId: (id: string, serverPhotoId: string) => void;
  clearSlotImage: (id: string) => void;
  resetSlots: () => void;
};

export const useCameraStore = create<CameraState>()(
  persist(
    (set, get) => ({
      ratio: "4:5", ratioLocked: false, mode: "normal", lens: "wide", iso: 400, isoMode: "auto", exposure: 130,
      zoom: 1, hdr: false, mirror: false, fairPreview: false, sharpening: false, stabilizer: false,
      filter: "Natural", slots: [], photoSessionId: null,
      setRatio: (ratio) => set((state) => state.ratioLocked ? {} : { ratio }),
      lockRatio: () => set({ ratioLocked: true }),
      unlockRatio: () => set({ ratioLocked: false }),
      setMode: (mode) => set({ mode }),
      setLens: (lens) => set({ lens }),
      setIso: (iso) => set({ iso }),
      setIsoMode: (isoMode) => set({ isoMode }),
      setExposure: (exposure) => set({ exposure }),
      setZoom: (zoom) => set({ zoom }),
      setPhotoSessionId: (photoSessionId) => set({ photoSessionId }),
      set: (patch) => set(patch),
      addSlot: (photo) => set({ slots: get().slots.length < 6 ? [...get().slots, photo] : get().slots }),
      removeSlot: (id) => {
        set({ slots: get().slots.filter((slot) => slot.id !== id) });
        void deleteLocalPhoto(id).catch((error: unknown) => console.error("Could not remove local photo.", error));
      },
      toggleFavorite: (id) => set({ slots: get().slots.map((slot) => slot.id === id ? { ...slot, favorite: !slot.favorite } : slot) }),
      setServerPhotoId: (id, serverPhotoId) => set({ slots: get().slots.map((slot) => slot.id === id ? { ...slot, serverPhotoId } : slot) }),
      clearSlotImage: (id) => set({ slots: get().slots.map((slot) => slot.id === id ? { ...slot, dataUrl: "" } : slot) }),
      resetSlots: () => {
        const ids = get().slots.map((slot) => slot.id);
        set({ slots: [], photoSessionId: null, ratioLocked: false });
        void Promise.all(ids.map((id) => deleteLocalPhoto(id))).catch((error: unknown) => console.error("Could not clear local photos.", error));
      }
    }),
    {
      name: "smart-lens-state",
      partialize: (state) => ({
        ratio: state.ratio,
        ratioLocked: state.ratioLocked,
        mode: state.mode,
        lens: state.lens,
        isoMode: state.isoMode,
        stabilizer: state.stabilizer,
        slots: state.slots.map((slot) => ({ ...slot, dataUrl: "" })),
        photoSessionId: state.photoSessionId
      })
    }
  )
);
