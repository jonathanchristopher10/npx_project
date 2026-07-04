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

function loadImage(src: string, crossOrigin: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

/**
 * Draw the generated image and burn the NETFLIX + show logo onto the top, so
 * the downloaded / shared file carries the branding (matching what's on screen).
 * Returns null if the source image can't be drawn to a canvas (e.g. blocked by
 * CORS), so callers can fall back to the raw image.
 */
export async function renderBrandedImage(
  imageUrl: string,
  opts: { title: string; accent: string },
): Promise<Blob | null> {
  try {
    const isDataUrl = imageUrl.startsWith("data:");
    const img = await loadImage(imageUrl, !isDataUrl);
    const w = img.naturalWidth;
    const h = img.naturalHeight;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, w, h);

    // Top scrim for legibility.
    const scrim = ctx.createLinearGradient(0, 0, 0, h * 0.22);
    scrim.addColorStop(0, "rgba(0,0,0,0.55)");
    scrim.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h * 0.22);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = w * 0.012;

    // NETFLIX wordmark
    const nSize = Math.round(w * 0.032);
    ctx.font = `800 ${nSize}px Arial, Helvetica, sans-serif`;
    ctx.fillStyle = "#e50914";
    // letterSpacing is supported in modern canvas; ignored where unavailable.
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${Math.round(nSize * 0.35)}px`;
    ctx.fillText("NETFLIX", w / 2, h * 0.05);

    // Show title
    const tSize = Math.round(w * 0.075);
    ctx.font = `900 ${tSize}px Arial, Helvetica, sans-serif`;
    ctx.fillStyle = opts.accent;
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px";
    ctx.fillText(opts.title.toUpperCase(), w / 2, h * 0.05 + nSize * 1.6);

    return await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png"),
    );
  } catch {
    return null;
  }
}
