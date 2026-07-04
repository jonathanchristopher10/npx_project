"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { drawToJpegDataUrl, fileToImage } from "@/lib/image";

type Props = {
  /** Called with a JPEG data URL once the user confirms a shot. */
  onConfirm: (dataUrl: string) => void;
};

export default function CameraCapture({ onConfirm }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    setError(null);
    setReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setReady(true);
      }
    } catch {
      setError(
        "We couldn't access your camera. Grant permission, or upload a photo instead.",
      );
    }
  }, []);

  useEffect(() => {
    startCamera();
    return stopStream;
  }, [startCamera, stopStream]);

  const takePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const dataUrl = drawToJpegDataUrl(
      video,
      video.videoWidth,
      video.videoHeight,
    );
    setCaptured(dataUrl);
    stopStream();
  };

  const retake = () => {
    setCaptured(null);
    startCamera();
  };

  const onFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const img = await fileToImage(file);
      const dataUrl = drawToJpegDataUrl(img, img.naturalWidth, img.naturalHeight);
      setCaptured(dataUrl);
      stopStream();
      setError(null);
    } catch {
      setError("That image couldn't be read. Try another one.");
    }
  };

  return (
    <div className="flex w-full flex-col items-center">
      <h2 className="text-2xl font-bold">Take your photo</h2>
      <p className="mt-2 text-center text-muted">
        Face the camera in good lighting for the best result.
      </p>

      <div className="relative mt-6 aspect-square w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-black">
        {captured ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={captured}
            alt="Your captured photo"
            className="h-full w-full object-cover"
          />
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-full w-full -scale-x-100 object-cover"
          />
        )}

        {!captured && !ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">
            Starting camera…
          </div>
        )}
      </div>

      {error && (
        <p className="mt-4 max-w-sm text-center text-sm text-brand">{error}</p>
      )}

      {/* controls */}
      <div className="mt-6 flex w-full max-w-sm flex-col gap-3">
        {captured ? (
          <>
            <button
              onClick={() => onConfirm(captured)}
              className="rounded-full bg-brand py-4 text-lg font-bold text-white transition-transform hover:scale-105 active:scale-95"
            >
              Use this photo
            </button>
            <button
              onClick={retake}
              className="rounded-full border border-border py-3 font-semibold text-foreground transition-colors hover:bg-card"
            >
              Retake
            </button>
          </>
        ) : (
          <>
            <button
              onClick={takePhoto}
              disabled={!ready}
              className="rounded-full bg-brand py-4 text-lg font-bold text-white transition-transform enabled:hover:scale-105 enabled:active:scale-95 disabled:opacity-40"
            >
              Capture
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full border border-border py-3 font-semibold text-muted transition-colors hover:bg-card hover:text-foreground"
            >
              Upload a photo instead
            </button>
          </>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="user"
        onChange={onFilePicked}
        className="hidden"
      />
    </div>
  );
}
