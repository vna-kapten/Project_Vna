export function captureFrame(video: HTMLVideoElement, ratio: "4:5" | "16:9", mirror = false, zoom = 1) {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  if (!sourceWidth || !sourceHeight) return null;

  const targetRatio = ratio === "4:5" ? 4 / 5 : 16 / 9;
  let baseCropWidth = sourceWidth;
  let baseCropHeight = sourceWidth / targetRatio;
  if (baseCropHeight > sourceHeight) {
    baseCropHeight = sourceHeight;
    baseCropWidth = sourceHeight * targetRatio;
  }
  const safeZoom = Math.max(1, zoom);
  const cropWidth = baseCropWidth / safeZoom;
  const cropHeight = baseCropHeight / safeZoom;
  const sx = (sourceWidth - cropWidth) / 2;
  const sy = (sourceHeight - cropHeight) / 2;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(baseCropWidth);
  canvas.height = Math.round(baseCropHeight);
  const context = canvas.getContext("2d");
  if (!context) return null;
  if (mirror) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(video, sx, sy, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 1);
}
