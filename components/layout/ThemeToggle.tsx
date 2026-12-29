"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/theme";
import { PixelIcon } from "./PixelIcon";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const isDark = () => document.documentElement.dataset.theme === "dark";

function setDark(dark: boolean) {
  const theme = dark ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
  listeners.forEach((notify) => notify());
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return (
    <button
      type="button"
      className="grid size-11 place-items-center rounded-sm hover:bg-current/10"
      aria-pressed={dark}
      aria-label="Dark mode"
      title={dark ? "Dark mode is on" : "Dark mode is off"}
      onClick={() => setDark(!dark)}
    >
      <PixelIcon name={dark ? "sun" : "moon"} />
    </button>
  );
}
