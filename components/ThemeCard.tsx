import Image from "next/image";
import Link from "next/link";
import type { Theme } from "@/lib/themes";

export default function ThemeCard({ theme }: { theme: Theme }) {
  return (
    <Link
      href={`/create?theme=${theme.id}`}
      className="group/card flex flex-col items-center gap-3 opacity-100 transition-all duration-200 hover:!opacity-100 hover:scale-105 group-hover/cards:opacity-50"
    >
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-br ${theme.gradient} ring-2 ring-transparent transition-all duration-200 group-hover/card:ring-white`}
      >
        <Image
          src={theme.poster}
          alt={`${theme.title} poster`}
          fill
          sizes="(max-width: 640px) 50vw, 200px"
          className="object-cover"
        />
      </div>
      <span className="text-sm font-medium text-muted transition-colors group-hover/card:text-foreground">
        {theme.title}
      </span>
    </Link>
  );
}
