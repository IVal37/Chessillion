import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";

/** The ivory reading pages: a title, then content on a calm measure. */
export function Page({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-8 sm:pt-14">
        <h1 className="font-display text-[2.6rem] leading-[1.05] sm:text-6xl">{title}</h1>
        {intro && <div className="mt-3 max-w-[60ch] text-ink-soft">{intro}</div>}
        <div className="mt-9">{children}</div>
      </main>
    </>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="border-l-2 border-brick py-1 pl-4">
      <p>{message}</p>
      <button type="button" className="btn btn-quiet mt-3" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <p className="border-l-2 border-gold py-0.5 pl-4 text-[0.95rem] text-ink-soft">{children}</p>
  );
}
