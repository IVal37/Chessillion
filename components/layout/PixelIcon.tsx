/** The header's icons, 12 pixels square and shown at twice that. */
const ICONS = {
  help: "M4 1h4v1h-4zM3 2h2v2h-2zM7 2h2v3h-2zM6 5h2v1h-2zM5 6h2v2h-2zM5 9h2v2h-2z",
  sun: "M4 4h4v4h-4zM5 0h2v2h-2zM5 10h2v2h-2zM0 5h2v2h-2zM10 5h2v2h-2zM2 2h1v1h-1zM9 2h1v1h-1zM2 9h1v1h-1zM9 9h1v1h-1z",
  moon: "M4 1h3v1h-3zM3 2h3v1h-3zM2 3h3v1h-3zM1 4h4v3h-4zM1 7h5v1h-5zM2 8h9v1h-9zM3 9h7v1h-7zM4 10h5v1h-5zM10 7h1v1h-1z",
  sound: "M0 4h3v4h-3zM3 3h1v6h-1zM4 2h1v8h-1zM5 1h1v10h-1zM8 4h1v4h-1zM10 2h1v8h-1z",
  muted:
    "M0 4h3v4h-3zM3 3h1v6h-1zM4 2h1v8h-1zM5 1h1v10h-1zM7 4h1v1h-1zM8 5h1v1h-1zM9 6h1v1h-1zM10 7h1v1h-1zM10 4h1v1h-1zM9 5h1v1h-1zM8 6h1v1h-1zM7 7h1v1h-1z",
};

export function PixelIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className="size-6"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden
    >
      <path d={ICONS[name]} />
    </svg>
  );
}
