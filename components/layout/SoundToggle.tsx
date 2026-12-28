"use client";

import { useSyncExternalStore } from "react";
import { audio } from "@/lib/audio/manager";

export function SoundToggle() {
  const muted = useSyncExternalStore(audio.subscribe, audio.isMuted, () => false);
  return (
    <button
      type="button"
      className="grid size-11 place-items-center rounded-sm hover:bg-current/10"
      aria-pressed={!muted}
      aria-label="Sound"
      title={muted ? "Sound is off" : "Sound is on"}
      onClick={() => {
        audio.unlock();
        audio.setMuted(!muted);
        if (muted) audio.play("move");
      }}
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
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
        {muted ? (
          <path d="M16 9.5l5 5m0-5l-5 5" />
        ) : (
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
        )}
      </svg>
    </button>
  );
}
