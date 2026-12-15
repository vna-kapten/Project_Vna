"use client";

import { useEffect, useRef, useState } from "react";
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { MEDIAPIPE_WASM_BASE_URL } from "@/lib/camera/vision";

export type CameraGesture = "open_palm" | "peace" | "thumb" | "fist" | null;
export type GestureStatus = "loading" | "ready" | "no-hand" | "unavailable";

function distanceFromWrist(
  landmarks: { x: number; y: number }[],
  tip: number,
  joint: number
) {
  const wrist = landmarks[0];
  const tipPoint = landmarks[tip];
  const jointPoint = landmarks[joint];
  const tipDistance = Math.hypot(tipPoint.x - wrist.x, tipPoint.y - wrist.y);
  const jointDistance = Math.hypot(jointPoint.x - wrist.x, jointPoint.y - wrist.y);
  return tipDistance > jointDistance * 1.12;
}

function recognizeGesture(landmarks: { x: number; y: number }[]): CameraGesture {
  const indexUp = distanceFromWrist(landmarks, 8, 6);
  const middleUp = distanceFromWrist(landmarks, 12, 10);
  const ringUp = distanceFromWrist(landmarks, 16, 14);
  const pinkyUp = distanceFromWrist(landmarks, 20, 18);
  const thumbUp = landmarks[4].y < landmarks[2].y - 0.08;

  if (indexUp && middleUp && !ringUp && !pinkyUp) return "peace";
  if (indexUp && middleUp && ringUp && pinkyUp) return "open_palm";
  if (thumbUp && !indexUp && !middleUp && !ringUp && !pinkyUp) return "thumb";
  if (!indexUp && !middleUp && !ringUp && !pinkyUp) return "fist";
  return null;
}

export function useGestureControl(
  videoRef: React.RefObject<HTMLVideoElement>,
  onGesture: (gesture: Exclude<CameraGesture, null>) => void,
  enabled = true
) {
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const lastGestureRef = useRef<CameraGesture>(null);
  const lastTriggerRef = useRef(0);
  const lastInferenceRef = useRef(0);
  const [gesture, setGesture] = useState<CameraGesture>(null);
  const [status, setStatus] = useState<GestureStatus>("loading");

  useEffect(() => {
    let active = true;
    let landmarker: HandLandmarker | null = null;

    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_BASE_URL);
        const options = {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task"
          },
          runningMode: "VIDEO" as const,
          numHands: 1
        };
        try {
          landmarker = await HandLandmarker.createFromOptions(vision, {
            ...options,
            baseOptions: { ...options.baseOptions, delegate: "GPU" }
          });
        } catch {
          landmarker = await HandLandmarker.createFromOptions(vision, {
            ...options,
            baseOptions: { ...options.baseOptions, delegate: "CPU" }
          });
        }
        if (active) {
          landmarkerRef.current = landmarker;
          setStatus("ready");
        } else {
          landmarker.close();
        }
      } catch {
        if (active) setStatus("unavailable");
      }
    }

    void init();
    return () => {
      active = false;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      const video = videoRef.current;
      const now = performance.now();
      if (
        enabled &&
        video &&
        video.readyState >= 2 &&
        landmarkerRef.current &&
        now - lastInferenceRef.current >= 120
      ) {
        lastInferenceRef.current = now;
        try {
          const result = landmarkerRef.current.detectForVideo(video, now);
          const landmarks = result.landmarks[0];
          const detected = landmarks ? recognizeGesture(landmarks) : null;
          setGesture(detected);
          setStatus(landmarks ? "ready" : "no-hand");

          if (detected && detected !== lastGestureRef.current && Date.now() - lastTriggerRef.current >= 1500) {
            lastTriggerRef.current = Date.now();
            onGesture(detected);
          }
          lastGestureRef.current = detected;
        } catch {
          setStatus("unavailable");
        }
      }
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [videoRef, enabled, onGesture]);

  return { gesture, status };
}
