import day from "@/app/title/day.png";
import doors from "@/app/title/doors.png";
import gateDay from "@/app/title/gate-day.png";
import gateNight from "@/app/title/gate-night.png";
import night from "@/app/title/night.png";
import pawnBack from "@/app/title/pawn-back.png";
import pawnFront from "@/app/title/pawn.png";
import { audio } from "@/lib/audio/manager";

/** Where things are in the title picture, in its own pixels. See scripts/draw-title.ts. */
const SCENE = { width: 720, height: 330, centre: 360, eye: 174, wall: 191, pawn: 234 };
const CLOSE_UP = { x: 268, y: 141, width: 184, height: 76 };
const GATE = { radius: 7, height: 17 };
const PAWN = { width: 21, height: 28 };
/** How far below the eye the pawn starts, and how far it gets before the doors close. */
const START = SCENE.pawn - SCENE.eye;
const END = 13;

/** In milliseconds. */
const TURN = 260;
const WALK = 1700;
const CLOSING = { at: TURN + WALK - 120, length: 420 };
const SHUT = CLOSING.at + CLOSING.length;
const DARK = { at: SHUT + 260, length: 260 };
const STEPS = 7;
const NIGHTFALL = "#0d1711";
/** A slow connection should not keep anyone from the question. */
const PATIENCE = 500;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const loaded = new Map<string, Promise<HTMLImageElement>>();
function load({ src }: { src: string }) {
  let image = loaded.get(src);
  if (!image) {
    const element = new Image();
    element.src = src;
    image = element.decode().then(() => element);
    image.catch(() => loaded.delete(src));
    loaded.set(src, image);
  }
  return image;
}

/** Fetches the pictures of the walk ahead of time. */
export function prepareWalk() {
  const dark = document.documentElement.dataset.theme === "dark";
  return Promise.all(
    [dark ? night : day, dark ? gateNight : gateDay, doors, pawnFront, pawnBack].map(load),
  );
}

/**
 * The pawn on the title screen turns round and walks through the gate, the camera follows it, and
 * the doors close. Resolves when the screen is dark. Any key or click ends it early. It takes over
 * exactly where the still picture stands, on a canvas with the same pixel size.
 */
export async function walkIn(page: HTMLElement, signal: AbortSignal): Promise<void> {
  // The pawn stands on the middle of the lower edge.
  const stage = page.querySelector(".title-scene");
  if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const images = await Promise.race([
    prepareWalk().catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), PATIENCE)),
  ]);
  if (!images || signal.aborted) return;
  const [scene, closeUp, leaves, front, back] = images as [
    HTMLImageElement,
    HTMLImageElement,
    HTMLImageElement,
    HTMLImageElement,
    HTMLImageElement,
  ];

  const place = stage.getBoundingClientRect();
  const style = getComputedStyle(page);
  const px = Number.parseFloat(style.getPropertyValue("--px"));
  // The canvas starts off screen by less than a pixel of art, so that both pictures line up.
  const middle = Math.ceil((place.left + place.width / 2) / px);
  const feet = Math.ceil(place.bottom / px);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(innerWidth / px) + 1;
  canvas.height = Math.ceil(innerHeight / px) + 1;
  canvas.className = "title-walk";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    left: `${place.left + place.width / 2 - middle * px}px`,
    top: `${place.bottom - feet * px}px`,
    width: `${canvas.width * px}px`,
    height: `${canvas.height * px}px`,
  });
  const context = canvas.getContext("2d");
  if (!context) return;
  const { width, height } = canvas;
  const sky = style.getPropertyValue("--sky");
  const ground = style.getPropertyValue("--ground");

  // Up close, one pixel of the close-up is one pixel on the screen, unless the screen is low.
  const zoomed = height < 210 ? 8 : 12;
  const wallFrom = feet - (SCENE.pawn - SCENE.wall);
  const wallTo = Math.round(Math.min(height * 0.9, height / 2 + 10 * zoomed));

  let step = 0;
  let shut = false;
  const draw = (t: number) => {
    const walked = clamp((t - TURN) / WALK);
    const pace = 0.5 * walked + 0.5 * walked * walked * (3 - 2 * walked);
    const zoom = zoomed ** pace;
    const wall = mix(wallFrom, wallTo, pace);
    const centre = mix(middle, Math.round(width / 2), pace);
    const jolt = t > SHUT && t < SHUT + 200 ? (Math.floor((t - SHUT) / 40) % 2 ? -1 : 2) : 0;
    const X = (x: number) => Math.round(centre + (x - SCENE.centre) * zoom);
    const Y = (y: number) => Math.round(wall + (y - SCENE.wall) * zoom) + jolt;
    const picture = (image: HTMLImageElement, x: number, y: number, w: number, h: number) =>
      context.drawImage(image, X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y));

    context.globalAlpha = 1;
    context.imageSmoothingEnabled = false;
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    context.fillStyle = ground;
    context.fillRect(0, Y(SCENE.wall), width, height);
    picture(scene, 0, 0, SCENE.width, SCENE.height);
    // The finer picture takes over as soon as there is room for its detail.
    context.imageSmoothingEnabled = zoom < zoomed;
    context.imageSmoothingQuality = "high";
    context.globalAlpha = clamp((zoom - 1.3) / 1.2);
    picture(closeUp, CLOSE_UP.x, CLOSE_UP.y, CLOSE_UP.width, CLOSE_UP.height);
    context.globalAlpha = 1;

    // The pawn. It shrinks with the distance, as everything on the board does.
    const down = START / (1 + walked * (START / END - 1));
    const size = (down / START) * zoom;
    const stride = walked * STEPS;
    const turning = t < TURN;
    const hop = turning
      ? Math.sin((t / TURN) * Math.PI) * 5
      : Math.abs(Math.sin(stride * Math.PI)) * 4 * size;
    const ground0 = Y(SCENE.eye + down);
    const w = Math.max(3, Math.round(PAWN.width * size));
    const h = Math.max(4, Math.round(PAWN.height * size));
    const left = Math.round(centre - w / 2);
    if (!turning) {
      context.fillStyle = "rgb(13 23 17 / 0.35)";
      context.fillRect(left + Math.round(w * 0.08), ground0 - 1, Math.round(w * 0.84), 2);
    }
    context.imageSmoothingEnabled = !turning;
    context.drawImage(
      turning && t < TURN / 2 ? front : back,
      left,
      ground0 - h - Math.round(hop),
      w,
      h,
    );

    // The doors swing shut from both sides.
    const closed = clamp((t - CLOSING.at) / CLOSING.length) ** 2;
    if (closed > 0) {
      const half = leaves.naturalWidth / 2;
      const top = Y(SCENE.wall - GATE.height);
      const tall = Y(SCENE.wall) - top;
      const reach = X(SCENE.centre) - X(SCENE.centre - GATE.radius);
      const leaf = Math.round(reach * closed);
      const [hinge, other] = [X(SCENE.centre) - reach, X(SCENE.centre) + reach];
      context.imageSmoothingEnabled = closed < 1 || zoom < zoomed;
      context.drawImage(leaves, 0, 0, half, leaves.naturalHeight, hinge, top, leaf, tall);
      context.drawImage(leaves, half, 0, half, leaves.naturalHeight, other - leaf, top, leaf, tall);
    }
    // Dust from under the doors.
    const dust = (t - SHUT) / 420;
    if (dust > 0 && dust < 1) {
      context.fillStyle = `rgb(245 236 208 / ${0.8 * (1 - dust)})`;
      for (let i = -6; i <= 6; i++) {
        const away = i * (10 + 7 * dust) + Math.sin(i * 5) * 4;
        const rise = Math.abs(Math.sin(i * 7)) * 12 * dust;
        context.fillRect(Math.round(centre + away), Math.round(Y(SCENE.wall) - 2 - rise), 3, 3);
      }
    }
    const dark = Math.ceil(clamp((t - DARK.at) / DARK.length) * 5) / 5;
    if (dark > 0) {
      context.globalAlpha = dark;
      context.fillStyle = NIGHTFALL;
      context.fillRect(0, 0, width, height);
    }

    if (!turning && Math.floor(stride) > step) {
      step = Math.floor(stride);
      audio.play("move", 0.8 - walked * 0.4);
    }
    if (t >= SHUT && !shut) {
      shut = true;
      audio.play("gate");
    }
  };

  const end = DARK.at + DARK.length;
  draw(0);
  page.append(canvas);
  page.dataset.leaving = "";
  await new Promise<void>((resolve) => {
    let frame = 0;
    let began = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointerdown", finish);
      removeEventListener("keydown", skip);
      signal.removeEventListener("abort", finish);
      draw(end);
      resolve();
    };
    const skip = (e: KeyboardEvent) => {
      if (!e.repeat) finish();
    };
    const tick = (now: number) => {
      began ||= now;
      if (now - began >= end) return finish();
      draw(now - began);
      frame = requestAnimationFrame(tick);
    };
    addEventListener("pointerdown", finish);
    addEventListener("keydown", skip);
    signal.addEventListener("abort", finish);
    frame = requestAnimationFrame(tick);
  });
}
