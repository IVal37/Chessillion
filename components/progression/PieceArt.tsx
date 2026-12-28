import { useId } from "react";
import type { Tier } from "@/types/content";

/**
 * Original chess pieces, drawn as turned wood seen from the board's viewing angle. The origin is
 * the centre of the base, y grows downwards, and one unit matches one unit of the board.
 */

const TILT = 0.5;

const PALETTES = {
  boxwood: {
    light: "#f3dfb1",
    mid: "#d3ab68",
    dark: "#86602f",
    top: "#e6c78c",
    line: "#5d4220",
    hollow: "#5d4220",
  },
  ivory: {
    light: "#fffdf6",
    mid: "#e4dcc8",
    dark: "#a2987f",
    top: "#f7f2e5",
    line: "#6f6751",
    hollow: "#7c735c",
  },
};
type Palette = (typeof PALETTES)["boxwood"];
type PartProps = { fill: string; palette: Palette };

function Disc({ y, r, h, fill, palette }: PartProps & { y: number; r: number; h: number }) {
  const ry = r * TILT;
  return (
    <g>
      <path d={`M${-r} ${y - h}V${y}A${r} ${ry} 0 0 0 ${r} ${y}V${y - h}Z`} fill={fill} />
      <ellipse cy={y - h} rx={r} ry={ry} fill={palette.top} />
    </g>
  );
}

/** A concave stem that narrows from r0 at y0 to r1 at y1. */
function Stem({
  y0,
  r0,
  y1,
  r1,
  fill,
}: {
  y0: number;
  r0: number;
  y1: number;
  r1: number;
  fill: string;
}) {
  const bend = y0 + (y1 - y0) * 0.42;
  return (
    <path
      d={`M${-r0} ${y0}C${-r0 * 0.62} ${bend} ${-r1} ${bend} ${-r1} ${y1}A${r1} ${r1 * TILT} 0 0 0 ${r1} ${y1}C${r1} ${bend} ${r0 * 0.62} ${bend} ${r0} ${y0}A${r0} ${r0 * TILT} 0 0 1 ${-r0} ${y0}Z`}
      fill={fill}
    />
  );
}

function Pedestal({ r, fill, palette }: PartProps & { r: number }) {
  return (
    <>
      <Disc y={0} r={r} h={6} fill={fill} palette={palette} />
      <Disc y={-6} r={r * 0.8} h={4} fill={fill} palette={palette} />
    </>
  );
}

function Pawn({ fill, ball, palette }: PartProps & { ball: string }) {
  return (
    <>
      <Pedestal r={18} fill={fill} palette={palette} />
      <Stem y0={-11} r0={12} y1={-33} r1={5.5} fill={fill} />
      <Disc y={-32} r={9.5} h={3} fill={fill} palette={palette} />
      <circle cy={-45} r={11} fill={ball} />
    </>
  );
}

function Knight({ fill, palette }: PartProps) {
  return (
    <>
      <Pedestal r={20} fill={fill} palette={palette} />
      <path
        d="M-14-12C-19-30-18-50-9-61C-7-63.5-6.5-65-7-68L-6-79L1-71C10-70 16-64 19-56L26-45C28-41 26-36 21.5-35.5C18-35 15.5-37 12.5-38C9-39 6-38 5.5-35C6-28 14-24 14-12A14 7 0 0 1-14-12Z"
        fill={fill}
      />
      <path
        d="M-9-61C-15-50-15-32-10-14"
        fill="none"
        stroke={palette.line}
        strokeOpacity={0.45}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <path
        d="M-3-66C-9-54-10-42-7-30"
        fill="none"
        stroke={palette.light}
        strokeOpacity={0.75}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <path
        d="M5.5-35C2-38 1-42 2-46"
        fill="none"
        stroke={palette.line}
        strokeOpacity={0.55}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <path
        d="M17.5-40.5C20-39 22-39 24-40"
        fill="none"
        stroke={palette.line}
        strokeOpacity={0.6}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
      <ellipse cx={9.5} cy={-57} rx={2.2} ry={1.7} fill={palette.line} />
      <circle cx={22.5} cy={-44} r={1.2} fill={palette.line} />
    </>
  );
}

function Bishop({ fill, ball, palette }: PartProps & { ball: string }) {
  return (
    <>
      <Pedestal r={20} fill={fill} palette={palette} />
      <Stem y0={-11} r0={13} y1={-46} r1={5.5} fill={fill} />
      <Disc y={-44} r={11} h={3} fill={fill} palette={palette} />
      <Disc y={-48} r={7.5} h={2.5} fill={fill} palette={palette} />
      <path d="M-8-51C-15-62-7-74 0-83C7-74 15-62 8-51A8 4 0 0 1-8-51Z" fill={fill} />
      <path d="M2.5-59L9.5-71" stroke={palette.line} strokeWidth={2.4} strokeLinecap="round" />
      <circle cy={-85} r={3.4} fill={ball} />
    </>
  );
}

function Rook({ fill, palette }: PartProps) {
  return (
    <>
      <Pedestal r={21} fill={fill} palette={palette} />
      <Stem y0={-11} r0={14.5} y1={-48} r1={10.5} fill={fill} />
      <Disc y={-47} r={15} h={3.5} fill={fill} palette={palette} />
      <path d="M-15-51V-65A15 7.5 0 0 1 15-65V-51A15 7.5 0 0 1-15-51Z" fill={fill} />
      <ellipse cy={-65} rx={15} ry={7.5} fill={palette.top} />
      <ellipse cy={-64.5} rx={10} ry={4.6} fill={palette.hollow} />
      <g fill={palette.hollow}>
        <path d="M-9.5-59.3V-54.3L-4.5-52.9V-57.9Z" />
        <path d="M4.5-57.9V-52.9L9.5-54.3V-59.3Z" />
        <path d="M-2.6-72.6H2.6V-69H-2.6Z" />
      </g>
    </>
  );
}

function Queen({ fill, ball, palette }: PartProps & { ball: string }) {
  const points = [-15, -9, 0, 9, 15];
  return (
    <>
      <Pedestal r={22} fill={fill} palette={palette} />
      <Stem y0={-11} r0={15} y1={-60} r1={6.5} fill={fill} />
      <Disc y={-57} r={12.5} h={3.5} fill={fill} palette={palette} />
      <Disc y={-61} r={8.5} h={2.5} fill={fill} palette={palette} />
      <path
        d="M-7-64C-8-74-12-81-16-86L-9.5-82L-7-90L0-82.5L7-90L9.5-82L16-86C12-81 8-74 7-64A7 3.5 0 0 1-7-64Z"
        fill={fill}
      />
      <path
        d="M-10.5-78C-5-74.5 5-74.5 10.5-78"
        fill="none"
        stroke={palette.line}
        strokeOpacity={0.45}
        strokeWidth={1.5}
      />
      {points.map((x) => (
        <circle
          key={x}
          cx={x === 0 ? 0 : x * (Math.abs(x) === 9 ? 0.8 : 1.1)}
          cy={Math.abs(x) === 15 ? -87.5 : Math.abs(x) === 9 ? -91.5 : -90}
          r={x === 0 ? 4 : 2.3}
          fill={ball}
        />
      ))}
    </>
  );
}

function King({ fill, palette }: PartProps) {
  const cross = "M0-106V-89M-6-99.5H6";
  return (
    <>
      <Pedestal r={22} fill={fill} palette={palette} />
      <Stem y0={-11} r0={15} y1={-62} r1={7} fill={fill} />
      <Disc y={-58} r={13} h={3.5} fill={fill} palette={palette} />
      <Disc y={-62} r={9} h={2.5} fill={fill} palette={palette} />
      <path d="M-7.5-65L-13-83A13 6 0 0 1 13-83L7.5-65A7.5 3.6 0 0 1-7.5-65Z" fill={fill} />
      <ellipse cy={-83} rx={13} ry={5.6} fill={palette.top} />
      <path d="M-8-84C-7-91 7-91 8-84A8 3.4 0 0 1-8-84Z" fill={fill} />
      <path d={cross} stroke={palette.dark} strokeWidth={5.4} strokeLinecap="round" />
      <path d={cross} stroke={palette.light} strokeWidth={3} strokeLinecap="round" />
    </>
  );
}

const ART = { pawn: Pawn, knight: Knight, bishop: Bishop, rook: Rook, queen: Queen, king: King };

/** For use inside an existing SVG. */
export function PieceShape({
  piece,
  tone = "boxwood",
}: {
  piece: Tier;
  tone?: keyof typeof PALETTES;
}) {
  const id = useId();
  const palette = PALETTES[tone];
  const Art = ART[piece];
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1={-20} x2={21} y1={0} y2={0}>
          <stop offset="0" stopColor={palette.mid} />
          <stop offset="0.26" stopColor={palette.light} />
          <stop offset="0.58" stopColor={palette.mid} />
          <stop offset="1" stopColor={palette.dark} />
        </linearGradient>
        <radialGradient id={`${id}b`} cx="0.36" cy="0.3" r="0.75">
          <stop offset="0" stopColor={palette.light} />
          <stop offset="0.5" stopColor={palette.mid} />
          <stop offset="1" stopColor={palette.dark} />
        </radialGradient>
      </defs>
      <Art fill={`url(#${id}s)`} ball={`url(#${id}b)`} palette={palette} />
    </g>
  );
}

/** A standalone piece, sized by its container. */
export function PieceIcon({
  piece,
  tone,
  className,
  label,
}: {
  piece: Tier;
  tone?: keyof typeof PALETTES;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      viewBox="-28 -111 56 125"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <PieceShape piece={piece} tone={tone} />
    </svg>
  );
}
