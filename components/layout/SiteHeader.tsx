import Link from "next/link";
import { SoundToggle } from "./SoundToggle";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

const LINKS = [
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/stats", label: "Stats" },
  { href: "/how-to-play", label: "How to play" },
];

export function SiteHeader({ home = false }: { home?: boolean }) {
  return (
    <header
      className={`relative z-20 mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-2 px-4 pt-3 sm:gap-x-6 sm:px-8 ${home ? "sm:pt-2" : "sm:pt-5"}`}
    >
      {!home && (
        <Link href="/" className="py-2" aria-label="Chessillion, home">
          <Wordmark className="w-[115px]" />
        </Link>
      )}
      <nav
        aria-label="Main"
        className={`flex items-center gap-x-3.5 font-display text-lg sm:gap-x-7 sm:text-2xl ${home ? "" : "order-last w-full sm:order-none sm:ml-auto sm:w-auto"}`}
      >
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="py-2.5 decoration-1 underline-offset-[0.35em] hover:underline"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className={`flex ${home ? "ml-auto" : "ml-auto sm:ml-0"}`}>
        <ThemeToggle />
        <SoundToggle />
      </div>
    </header>
  );
}
