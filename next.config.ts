import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** GitHub Pages only serves files: `npm run build:pages` leaves out every API route. */
const pages: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH,
  // Writes play/index.html, which every file host serves at /play/.
  trailingSlash: true,
  // Pages are .tsx and route handlers are .ts, so this skips the server without moving a file.
  pageExtensions: ["tsx"],
};

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Keeps Next's general agent rules out of AGENTS.md. Its upgrade note is still written there.
  agentRules: false,
  ...(process.env.NEXT_PUBLIC_STATIC === "1"
    ? pages
    : { headers: async () => [{ source: "/:path*", headers: securityHeaders }] }),
};

export default nextConfig;
