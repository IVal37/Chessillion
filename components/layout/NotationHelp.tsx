"use client";

import { useId, useRef } from "react";
import { NotationGuide } from "./NotationGuide";

/** A question mark that explains how chess moves are written. The clock keeps running behind it. */
export function NotationHelp() {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  return (
    <>
      <button
        type="button"
        className="grid size-11 place-items-center rounded-sm hover:bg-current/10"
        aria-label="Chess notation"
        aria-haspopup="dialog"
        title="Chess notation"
        onClick={() => dialog.current?.showModal()}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M9.4 9.6a2.6 2.6 0 1 1 3.9 2.3c-.9.5-1.3 1-1.3 2M12 16.9v.1" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-sm bg-page text-left text-base text-ink shadow-2xl backdrop:bg-black/55"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        // Straight back to typing: every second counts while a question is open.
        onClose={() =>
          document.querySelector<HTMLInputElement>('input[name="chessillion-answer"]')?.focus()
        }
      >
        <div className="p-6 sm:p-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id={title} className="font-display text-3xl leading-tight">
              Chess notation
            </h2>
            <button
              type="button"
              className="-mr-2 grid size-11 shrink-0 place-items-center rounded-sm text-2xl leading-none hover:bg-current/10"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <span aria-hidden>×</span>
            </button>
          </div>
          <NotationGuide />
        </div>
      </dialog>
    </>
  );
}
