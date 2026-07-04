"use client";

import { useEffect, useState } from "react";

const MESSAGES = [
  "Casting you in the role…",
  "Styling wardrobe & set…",
  "Adjusting the lighting…",
  "Rolling camera…",
  "Almost ready for your close-up…",
];

export default function LoadingState({ themeTitle }: { themeTitle: string }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % MESSAGES.length), 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex w-full flex-col items-center py-10 text-center">
      <div className="h-14 w-14 rounded-full border-4 border-border border-t-brand animate-spin-slow" />
      <h2 className="mt-8 text-2xl font-bold">Generating your {themeTitle} persona</h2>
      <p className="mt-3 min-h-6 text-muted transition-opacity">{MESSAGES[i]}</p>
      <p className="mt-6 text-xs text-muted/70">This usually takes 10–20 seconds.</p>
    </div>
  );
}
