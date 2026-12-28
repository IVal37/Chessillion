import Link from "next/link";
import { NotationHelp } from "@/components/layout/NotationHelp";
import { SoundToggle } from "@/components/layout/SoundToggle";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Wordmark } from "@/components/layout/Wordmark";

/** The same on both screens of a turn, so that only what lies below it changes. */
export function GameHeader() {
  return (
    <header className="relative flex items-center justify-between px-4 pt-2 sm:px-8 sm:pt-4 lg:px-12 lg:pt-5">
      <Link href="/" aria-label="Chessillion, home" className="py-2">
        <Wordmark className="w-[115px]" />
      </Link>
      <div className="-mr-3 flex">
        <NotationHelp />
        <ThemeToggle />
        <SoundToggle />
      </div>
    </header>
  );
}
