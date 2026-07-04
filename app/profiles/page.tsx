import Link from "next/link";
import ThemeCard from "@/components/ThemeCard";
import { THEMES } from "@/lib/themes";

export default function ProfilesPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-12">
      <div className="mb-10 text-center">
        <Link
          href="/"
          className="mb-6 inline-block text-sm text-muted transition-colors hover:text-foreground"
        >
          ← Back
        </Link>
        <h1 className="text-3xl font-bold sm:text-4xl">Who&apos;s watching?</h1>
        <p className="mt-3 text-muted">
          Choose a show to step into its world.
        </p>
      </div>

      <div className="group/cards grid grid-cols-2 gap-5 sm:grid-cols-3">
        {THEMES.map((theme) => (
          <ThemeCard key={theme.id} theme={theme} />
        ))}
      </div>
    </main>
  );
}
