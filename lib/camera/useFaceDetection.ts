"use client";
import { useEffect, useRef, useState } from "react";
import { FilesetResolver, FaceDetector } from "@mediapipe/tasks-vision";

export function useFaceDetection(videoRef: React.RefObject<HTMLVideoElement>) {
  const detectorRef = useRef<FaceDetector | null>(null);
  const [faces, setFaces] = useState<{ x: number; y: number; width: number; height: number }[]>([]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm"
        );
        const detector = await FaceDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite",
            delegate: "GPU"
          },
          runningMode: "VIDEO"
        });
        if (active) detectorRef.current = detector;
      } catch {
        // Browser fallback still provides manual focus and luminance.
      }
    }
    init();
    return () => { active = false; detectorRef.current?.close(); };
  }, []);

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      const video = videoRef.current;
      if (video && video.readyState >= 2 && detectorRef.current) {
        try {
          const result = detectorRef.current.detectForVideo(video, performance.now());
          setFaces(result.detections.map((d) => {
            const box = d.boundingBox!;
            return { x: box.originX / video.videoWidth, y: box.originY / video.videoHeight, width: box.width / video.videoWidth, height: box.height / video.videoHeight };
          }));
        } catch {}
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [videoRef]);

  return faces;
}
