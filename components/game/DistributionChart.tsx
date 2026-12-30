import { CURVE_STEPS, scorePosition, type Distribution } from "@/lib/game/distribution";
import { formatPoints } from "@/lib/game/points";
import { MAX_DISTANCE } from "@/lib/scoring/config";

const TICKS = [0, 100, 200, 300, 400, 500, 600, MAX_DISTANCE];
const HEIGHT = 100;
/** Headroom above the peak, so the marker always rises past the curve. */
const PEAK = 88;

/** Where a score landed among everyone's. The gold area is the players it beat. */
export function DistributionChart({
  score,
  distribution: { curve, beaten, estimated },
}: {
  score: number;
  distribution: Distribution;
}) {
  const peak = Math.max(...curve);
  const line = curve.map((share, i) => `${i} ${HEIGHT - (share / peak) * PEAK}`).join("L");
  const area = `M0 ${HEIGHT}L${line}L${CURVE_STEPS} ${HEIGHT}Z`;
  const at = (s: number) => `${scorePosition(s) * 100}%`;
  // Whole percentages, and never a claim to have beaten everybody.
  const percent = Math.min(99, Math.floor(beaten * 100));

  return (
    <figure data-testid="distribution" data-estimated={estimated}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6">
        <span className="font-serif text-xl">
          Better than <span data-testid="percentile">{percent}%</span> of players
        </span>
        {estimated && <span className="text-sm text-ink-soft">Estimated</span>}
      </figcaption>
      <div className="relative mt-5 h-36 sm:h-48" aria-hidden>
        <svg
          viewBox={`0 0 ${CURVE_STEPS} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="size-full overflow-visible"
        >
          <clipPath id="beaten">
            <rect width={scorePosition(score) * CURVE_STEPS} height={HEIGHT} />
          </clipPath>
          <path d={area} className="fill-stone" />
          <path d={area} className="fill-gold" clipPath="url(#beaten)" />
          <path
            d={`M${line}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink"
          style={{ left: at(score) }}
        />
        <span
          className="absolute bottom-full pb-0.5 text-sm font-semibold"
          style={{ left: at(score), transform: `translateX(-${at(score)})` }}
        >
          You
        </span>
      </div>
      <div className="relative h-6 border-t border-ink-soft text-sm text-ink-soft" aria-hidden>
        {TICKS.map((t) => (
          <span
            key={t}
            className="absolute top-1 tabular-nums"
            style={{ left: at(t), transform: `translateX(-${at(t)})` }}
          >
            {formatPoints(t)}
          </span>
        ))}
      </div>
    </figure>
  );
}
