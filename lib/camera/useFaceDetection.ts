"use client";
import { useEffect, useRef, useState } from "react";
import { FilesetResolver, FaceDetector } from "@mediapipe/tasks-vision";
import { MEDIAPIPE_WASM_BASE_URL } from "@/lib/camera/vision";

export function useFaceDetection(videoRef: React.RefObject<HTMLVideoElement>) {
  const detectorRef = useRef<FaceDetector | null>(null);
  const lastDetectionRef = useRef(0);
  const [faces, setFaces] = useState<{ x: number; y: number; width: number; height: number }[]>([]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_BASE_URL);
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
      const now = performance.now();
      if (video && video.readyState >= 2 && detectorRef.current && now - lastDetectionRef.current >= 120) {
        lastDetectionRef.current = now;
        try {
          const result = detectorRef.current.detectForVideo(video, now);
          setFaces(result.detections.map((d) => {
            const box = d.boundingBox!;
            return { x: box.originX / video.videoWidth, y: box.originY / video.videoHeight, width: box.width / video.videoWidth, height: box.height / video.videoHeight };
          }).sort((a, b) => (b.width * b.height) - (a.width * a.height)));
        } catch {}
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [videoRef]);

  return faces;
}
