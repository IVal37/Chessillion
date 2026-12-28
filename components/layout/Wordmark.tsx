import { HEIGHT, PATHS, WIDTH } from "./lettering";

/**
 * The name in its own pixel lettering, sized by its width. The `title` version has depth and an
 * outline, to stand in front of the scene. The plain one takes the colour of the text around it.
 */
export function Wordmark({
  className = "",
  title = false,
}: {
  className?: string;
  title?: boolean;
}) {
  return (
    <span className={`block ${className}`}>
      <span className="sr-only">Chessillion</span>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block w-full"
        shapeRendering="crispEdges"
        aria-hidden
      >
        {title && (
          <>
            <path d={PATHS.outline} fill="#0d1711" />
            <path d={PATHS.letterDepth} fill="#3f6a4c" />
            <path d={PATHS.pieceDepth} fill="#a0661a" />
          </>
        )}
        <path d={PATHS.letters} fill={title ? "#fffaea" : "currentColor"} />
        {title && <path d={PATHS.letterShade} fill="#e6dcb6" />}
        <path d={PATHS.pieces} fill={title ? "#ffc651" : "var(--color-piece)"} />
        {title && <path d={PATHS.pieceShade} fill="#eda52f" />}
      </svg>
    </span>
  );
}
