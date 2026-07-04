/** Max dimension (px) for the selfie we send to the model. */
export const MAX_DIMENSION = 1024;
export const JPEG_QUALITY = 0.9;

/**
 * Downscale a source (video frame or image) into a JPEG data URL, capping the
 * longest edge at MAX_DIMENSION. Keeps latency + Gemini cost down.
 */
export function drawToJpegDataUrl(
  source: HTMLVideoElement | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number,
): string {
  const scale = Math.min(1, MAX_DIMENSION / Math.max(sourceWidth, sourceHeight));
  const w = Math.round(sourceWidth * scale);
  const h = Math.round(sourceHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(source, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

/** Load a File into an HTMLImageElement (for the upload fallback). */
export function fileToImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}
