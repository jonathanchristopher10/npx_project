"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import GenderSelect from "@/components/GenderSelect";
import CameraCapture from "@/components/CameraCapture";
import LoadingState from "@/components/LoadingState";
import ResultView from "@/components/ResultView";
import { getTheme, type Gender } from "@/lib/themes";

type Step = "gender" | "camera" | "generating" | "result" | "error";

function CreateFlow() {
  const params = useSearchParams();
  const themeId = params.get("theme") ?? "";
  const theme = getTheme(themeId);

  const [step, setStep] = useState<Step>("gender");
  const [gender, setGender] = useState<Gender | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  if (!theme) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-muted">That show doesn&apos;t exist.</p>
        <Link href="/profiles" className="font-semibold text-brand">
          Choose a show
        </Link>
      </div>
    );
  }

  const generate = async (selfieDataUrl: string, g: Gender) => {
    setStep("generating");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ themeId: theme.id, gender: g, selfie: selfieDataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error ?? "Something went wrong. Please try again.");
        setStep("error");
        return;
      }
      setResultUrl(data.imageUrl);
      setStep("result");
    } catch {
      setErrorMsg("Network error. Check your connection and try again.");
      setStep("error");
    }
  };

  const startOver = () => {
    setStep("gender");
    setGender(null);
    setResultUrl(null);
    setErrorMsg("");
  };

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <Link
          href="/profiles"
          className="text-sm text-muted transition-colors hover:text-foreground"
        >
          ← Shows
        </Link>
        <span className="text-sm font-semibold" style={{ color: theme.accent }}>
          {theme.title}
        </span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        {step === "gender" && (
          <GenderSelect
            onSelect={(g) => {
              setGender(g);
              setStep("camera");
            }}
          />
        )}

        {step === "camera" && gender && (
          <CameraCapture onConfirm={(dataUrl) => generate(dataUrl, gender)} />
        )}

        {step === "generating" && <LoadingState themeTitle={theme.title} />}

        {step === "result" && resultUrl && (
          <ResultView
            imageUrl={resultUrl}
            themeTitle={theme.title}
            accent={theme.accent}
            onStartOver={startOver}
          />
        )}

        {step === "error" && (
          <div className="flex flex-col items-center gap-6 text-center">
            <p className="text-lg font-semibold text-brand">{errorMsg}</p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setStep("camera")}
                className="rounded-full bg-brand px-8 py-3 font-bold text-white transition-transform hover:scale-105 active:scale-95"
              >
                Try again
              </button>
              <button
                onClick={startOver}
                className="rounded-full py-2 font-semibold text-muted hover:text-foreground"
              >
                Start over
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <CreateFlow />
    </Suspense>
  );
}
