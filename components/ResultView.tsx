"use client";

import { useState } from "react";
import { renderBrandedImage } from "@/lib/image";

type Props = {
  imageUrl: string;
  themeTitle: string;
  accent: string;
  onStartOver: () => void;
};

export default function ResultView({
  imageUrl,
  themeTitle,
  accent,
  onStartOver,
}: Props) {
  const [busy, setBusy] = useState<null | "download" | "share">(null);

  const brandedBlob = () => renderBrandedImage(imageUrl, { title: themeTitle, accent });

  const download = async () => {
    setBusy("download");
    const blob = await brandedBlob();
    const href = blob ? URL.createObjectURL(blob) : imageUrl;
    const a = document.createElement("a");
    a.href = href;
    a.download = `nfx-persona-${themeTitle.toLowerCase().replace(/\s+/g, "-")}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (blob) setTimeout(() => URL.revokeObjectURL(href), 2000);
    setBusy(null);
  };

  const share = async () => {
    setBusy("share");
    try {
      const blob = await brandedBlob();
      if (navigator.share && blob) {
        const file = new File([blob], "nfx-persona.png", { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "NFX Persona",
            text: `Check out my ${themeTitle} persona!`,
          });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: "NFX Persona", url: imageUrl });
      } else {
        await download();
      }
    } catch {
      /* user cancelled or share failed — no-op */
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* full-bleed generated image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={`Your ${themeTitle} persona`}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* back / start over */}
      <button
        onClick={onStartOver}
        aria-label="Start over"
        className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-xl text-white backdrop-blur transition-transform active:scale-90"
        style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        ←
      </button>

      {/* top: NETFLIX + show logo */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent pb-16"
        style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
      >
        <div className="flex flex-col items-center gap-1 px-4 pt-2 text-center">
          <span className="text-[0.7rem] font-black uppercase tracking-[0.35em] text-brand">
            Netflix
          </span>
          <span
            className="text-3xl font-black uppercase leading-none"
            style={{ color: accent, textShadow: "0 2px 14px rgba(0,0,0,0.6)" }}
          >
            {themeTitle}
          </span>
        </div>
      </div>

      {/* bottom: floating actions */}
      <div
        className="absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-black via-black/75 to-transparent px-5 pt-24"
        style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
      >
        <button
          onClick={download}
          disabled={busy !== null}
          className="rounded-full bg-brand py-4 text-lg font-bold text-white transition-transform enabled:active:scale-95 disabled:opacity-60"
        >
          {busy === "download" ? "Preparing…" : "Download"}
        </button>
        <button
          onClick={share}
          disabled={busy !== null}
          className="rounded-full border border-white/40 bg-white/10 py-3.5 font-semibold text-white backdrop-blur transition-transform enabled:active:scale-95 disabled:opacity-60"
        >
          {busy === "share" ? "Sharing…" : "Share"}
        </button>
        <button
          onClick={onStartOver}
          className="py-1.5 text-sm font-semibold text-white/70 transition-colors hover:text-white"
        >
          Start over
        </button>
      </div>
    </div>
  );
}
