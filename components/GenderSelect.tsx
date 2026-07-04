"use client";

import type { Gender } from "@/lib/themes";

const OPTIONS: { value: Gender; label: string; emoji: string }[] = [
  { value: "female", label: "Female", emoji: "♀" },
  { value: "male", label: "Male", emoji: "♂" },
];

export default function GenderSelect({
  onSelect,
}: {
  onSelect: (gender: Gender) => void;
}) {
  return (
    <div className="flex w-full flex-col items-center">
      <h2 className="text-2xl font-bold">Pick your character</h2>
      <p className="mt-2 text-center text-muted">
        This helps us style your portrait.
      </p>

      <div className="mt-8 grid w-full max-w-sm grid-cols-2 gap-4">
        {OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onSelect(opt.value)}
            className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card py-8 transition-all hover:border-brand hover:bg-brand/10 active:scale-95"
          >
            <span className="text-4xl">{opt.emoji}</span>
            <span className="text-lg font-semibold">{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
