import "server-only";
import path from "node:path";
import { GameError } from "@/lib/game/errors";

export type ServerConfig =
  | { mode: "demo"; dataFile: string | null; allowTestClock: boolean }
  | {
      mode: "supabase";
      url: string;
      publishableKey: string;
      secretKey: string;
      googleEnabled: boolean;
    };

/**
 * Supabase mode needs all three variables. With none of them the app runs as a local demo. A
 * partial configuration is an error, so that a typo can never quietly turn production into a demo.
 */
export function serverConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const required = {
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: env.SUPABASE_SECRET_KEY,
  };
  const missing = Object.entries(required)
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length === 3) {
    return {
      mode: "demo",
      dataFile:
        env.CHESSILLION_DEMO_FILE === "memory"
          ? null
          : (env.CHESSILLION_DEMO_FILE ?? path.join(process.cwd(), ".chessillion", "demo-v4.json")),
      allowTestClock: env.CHESSILLION_E2E === "1",
    };
  }
  if (missing.length > 0) {
    console.error(`Chessillion is misconfigured. Missing: ${missing.join(", ")}`);
    throw new GameError("MISCONFIGURED", "Chessillion is not fully configured yet.");
  }
  return {
    mode: "supabase",
    url: required.NEXT_PUBLIC_SUPABASE_URL!,
    publishableKey: required.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    secretKey: required.SUPABASE_SECRET_KEY!,
    googleEnabled: env.NEXT_PUBLIC_GOOGLE_AUTH === "1",
  };
}
