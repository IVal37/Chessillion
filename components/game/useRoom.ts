import { useLayoutEffect, type RefObject } from "react";

/** At most this tall, there is only room for the question, its clock and the answer box. */
const SHORT = 520;
/** A phone keyboard is taller than this. The browser's own bars are not. */
const KEYBOARD = 100;

/**
 * Tells the styles how much of the hall can really be seen. Some phones make the page smaller when
 * the keyboard opens. An iPhone lays the keyboard over it and pushes the page up instead, so there
 * the hall is fitted to the part left in view.
 */
export function useRoom(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const hall = ref.current;
    const view = window.visualViewport;
    if (!hall || !view) return;
    const fit = () => {
      const page = document.documentElement.clientHeight;
      // Zooming in also shows less of the page, but is no reason to change it.
      const seen = view.scale > 1.01 ? page : view.height;
      const covered = page - seen > KEYBOARD;
      hall.toggleAttribute("data-short", seen <= SHORT);
      hall.toggleAttribute("data-covered", covered);
      hall.style.setProperty("--seen-height", `${seen}px`);
      hall.style.setProperty("--seen-top", `${covered ? view.offsetTop : 0}px`);
    };
    const resize = () => {
      fit();
      // Where even that is too little, the answer box matters most.
      if (hall.hasAttribute("data-covered")) hall.scrollTop = hall.scrollHeight;
    };
    resize();
    view.addEventListener("resize", resize);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", resize);
      view.removeEventListener("scroll", fit);
    };
  }, [ref]);
}
