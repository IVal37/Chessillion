"use client";

import { motion, useTransform } from "motion/react";
import { memo } from "react";
import { PIECE_LABEL } from "@/lib/game/pieces";
import { TIERS } from "@/types/content";
import { BOARD, diamond, stepCenter, VIEW_BOX } from "./geometry";
import { PieceShape } from "./PieceArt";
import type { Progression } from "./useProgression";

const Tiles = memo(function Tiles() {
  return (
    <g>
      <path
        transform="translate(0 26)"
        opacity={0.28}
        d={BOARD.ivoryLeft + BOARD.ivoryRight + BOARD.mossLeft + BOARD.mossRight}
        fill="#0c1610"
      />
      <path d={BOARD.ivoryLeft} fill="#b9b096" />
      <path d={BOARD.mossLeft} fill="#4b5f45" />
      <path d={BOARD.ivoryRight} fill="#968d74" />
      <path d={BOARD.mossRight} fill="#394a35" />
      <path d={BOARD.ivoryTop} fill="#f1ebdc" />
      <path d={BOARD.mossTop} fill="#748b6a" />
      <path
        d={BOARD.ivoryTop + BOARD.mossTop}
        fill="none"
        stroke="#243b2e"
        strokeOpacity={0.16}
        strokeWidth={0.8}
      />
    </g>
  );
});

/** The six steps double as the legend: each piece waits on its own. */
const Steps = memo(function Steps({ step }: { step: number }) {
  return (
    <g>
      {TIERS.map((tier, i) => {
        const at = i + 1;
        return (
          <g key={tier}>
            <path d={diamond(stepCenter(at))} fill="#c5a66b" />
            <path
              d={diamond(stepCenter(at), 0.8)}
              fill="none"
              stroke="#fbf3dc"
              strokeOpacity={0.75}
              strokeWidth={1.4}
            />
          </g>
        );
      })}
      {TIERS.toReversed().map((tier) => {
        const at = TIERS.indexOf(tier) + 1;
        const { x, y } = stepCenter(at);
        return (
          <g
            key={tier}
            transform={`translate(${x} ${y + 4}) scale(0.86)`}
            opacity={at > step ? 0.62 : 0}
            style={{ transition: "opacity 160ms" }}
          >
            <PieceShape piece={tier} tone="ivory" />
          </g>
        );
      })}
    </g>
  );
});

export function ProgressionBoard({
  progression,
  className = "",
}: {
  progression: Progression;
  className?: string;
}) {
  const { step, motion: m } = progression;
  const tier = TIERS[step - 1];
  const shadow = useTransform(m.lift, [0, -34], [0.42, 0.18]);
  const shadowScale = useTransform(m.lift, [0, -34], [1, 0.72]);
  const glowScale = useTransform(m.glow, [0, 1], [0.7, 1.35]);
  const around = { transformOrigin: "50% 50%", transformBox: "fill-box" } as const;

  return (
    <div
      className={`overflow-hidden ${className}`}
      role="img"
      aria-label={
        tier
          ? `Your piece became a ${PIECE_LABEL[tier].toLowerCase()}.`
          : "Six steps, from pawn to king. The rarer the answer, the higher the piece climbs."
      }
      data-testid="progression"
      data-piece={tier ?? "none"}
    >
      <svg viewBox={VIEW_BOX} className="size-full overflow-visible" aria-hidden>
        <Tiles />
        <Steps step={step} />
        <motion.g style={{ x: m.x, y: m.y }}>
          <motion.g style={{ opacity: m.glow, scale: glowScale, ...around }}>
            <ellipse rx={46} ry={26} fill="#f3dda6" opacity={0.75} />
            <ellipse rx={52} ry={30} fill="none" stroke="#c5a66b" strokeWidth={2.5} />
          </motion.g>
          <motion.ellipse
            cx={5}
            cy={3}
            rx={22}
            ry={12}
            fill="#141d17"
            style={{ opacity: shadow, scale: shadowScale, ...around }}
          />
          <motion.g style={{ y: m.lift }}>
            <motion.g
              style={{ scaleY: m.stretch, transformOrigin: "50% 100%", transformBox: "fill-box" }}
            >
              <g transform="translate(0 4)">
                <PieceShape piece={tier ?? "pawn"} />
              </g>
            </motion.g>
          </motion.g>
        </motion.g>
      </svg>
    </div>
  );
}
