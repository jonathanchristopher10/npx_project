import Link from "next/link";

export default function IntroPage() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 text-center">
      {/* backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 50% 30%, rgba(229,9,20,0.18), transparent 55%), linear-gradient(180deg, #0b0b0f 0%, #000 100%)",
        }}
      />

      <p className="animate-fade-up mb-4 text-sm font-semibold uppercase tracking-[0.4em] text-brand">
        NFX Persona
      </p>

      <h1
        className="animate-fade-up text-5xl font-extrabold leading-tight sm:text-7xl"
        style={{ animationDelay: "0.1s" }}
      >
        Step Into
        <br />
        the Story
      </h1>

      <p
        className="animate-fade-up mt-6 max-w-md text-base text-muted sm:text-lg"
        style={{ animationDelay: "0.2s" }}
      >
        Pick a show, take a selfie, and see yourself cast as one of its
        characters — reimagined by AI.
      </p>

      <Link
        href="/profiles"
        className="animate-fade-up animate-pulse-glow mt-12 rounded-full bg-brand px-10 py-4 text-lg font-bold text-white transition-transform hover:scale-105 active:scale-95"
        style={{ animationDelay: "0.35s" }}
      >
        Tap Here to Begin
      </Link>

      <p
        className="animate-fade-up mt-8 max-w-xs text-xs text-muted/70"
        style={{ animationDelay: "0.5s" }}
      >
        Your photo is used to generate your portrait and is stored securely.
      </p>
    </main>
  );
}
