"use client";

import { useSyncExternalStore } from "react";
import { audio } from "@/lib/audio/manager";
import { PixelIcon } from "./PixelIcon";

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
      <PixelIcon name={muted ? "muted" : "sound"} />
    </button>
  );
}
