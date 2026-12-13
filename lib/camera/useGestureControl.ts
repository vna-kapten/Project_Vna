"use client";

import { useEffect, useRef, useState } from "react";
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

export type CameraGesture = "open_palm" | "peace" | "thumb" | "fist" | null;

export function useGestureControl(
  videoRef: React.RefObject<HTMLVideoElement>,
  onGesture: (gesture: Exclude<CameraGesture, null>) => void,
  enabled = true
) {
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const lastGestureRef = useRef<CameraGesture>(null);
  const lastTriggerRef = useRef(0);
  const [gesture, setGesture] = useState<CameraGesture>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm"
        );
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        if (active) landmarkerRef.current = landmarker;
      } catch {
        landmarkerRef.current = null;
      }
    }
    init();
    return () => {
      active = false;
      landmarkerRef.current?.close();
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      const video = videoRef.current;
      if (enabled && video && video.readyState >= 2 && landmarkerRef.current) {
        try {
          const result = landmarkerRef.current.detectForVideo(video, performance.now());
          const landmarks = result.landmarks[0];
          let detected: CameraGesture = null;

          if (landmarks) {
            const thumbUp = landmarks[4].y < landmarks[3].y && landmarks[4].y < landmarks[2].y;
            const indexUp = landmarks[8].y < landmarks[6].y;
            const middleUp = landmarks[12].y < landmarks[10].y;
            const ringUp = landmarks[16].y < landmarks[14].y;
            const pinkyUp = landmarks[20].y < landmarks[18].y;

            if (indexUp && middleUp && !ringUp && !pinkyUp) detected = "peace";
            else if (indexUp && middleUp && ringUp && pinkyUp) detected = "open_palm";
            else if (thumbUp && !indexUp && !middleUp && !ringUp && !pinkyUp) detected = "thumb";
            else if (!indexUp && !middleUp && !ringUp && !pinkyUp) detected = "fist";
          }

          setGesture(detected);
          const now = Date.now();
          if (
            detected &&
            detected !== lastGestureRef.current &&
            now - lastTriggerRef.current > 1800
          ) {
            lastTriggerRef.current = now;
            onGesture(detected);
          }
          if (!detected) lastGestureRef.current = null;
          else if (detected !== lastGestureRef.current) lastGestureRef.current = detected;
        } catch {}
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [videoRef, enabled, onGesture]);

  return gesture;
}
