"use client";

import { useState } from "react";

type Props = {
  imageUrl: string;
  themeTitle: string;
  onStartOver: () => void;
};

export default function ResultView({ imageUrl, themeTitle, onStartOver }: Props) {
  const [sharing, setSharing] = useState(false);

  const download = () => {
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `nfx-persona-${themeTitle.toLowerCase().replace(/\s+/g, "-")}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const share = async () => {
    if (!navigator.share) {
      download();
      return;
    }
    try {
      setSharing(true);
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      const file = new File([blob], "nfx-persona.png", { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "NFX Persona",
          text: `Check out my ${themeTitle} persona!`,
        });
      } else {
        await navigator.share({ title: "NFX Persona", url: imageUrl });
      }
    } catch {
      /* user cancelled or share failed — no-op */
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="flex w-full flex-col items-center">
      <h2 className="text-2xl font-bold">You&apos;re in {themeTitle}!</h2>

      <div className="mt-6 w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={`Your ${themeTitle} persona`}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="mt-6 flex w-full max-w-sm flex-col gap-3">
        <button
          onClick={share}
          disabled={sharing}
          className="rounded-full bg-brand py-4 text-lg font-bold text-white transition-transform enabled:hover:scale-105 enabled:active:scale-95 disabled:opacity-50"
        >
          {sharing ? "Sharing…" : "Share"}
        </button>
        <button
          onClick={download}
          className="rounded-full border border-border py-3 font-semibold text-foreground transition-colors hover:bg-card"
        >
          Download
        </button>
        <button
          onClick={onStartOver}
          className="rounded-full py-3 font-semibold text-muted transition-colors hover:text-foreground"
        >
          Start over
        </button>
      </div>
    </div>
  );
}
