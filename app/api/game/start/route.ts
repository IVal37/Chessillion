import { LIMITS } from "@/lib/server/rate-limit";
import { route } from "@/lib/server/route";

export const POST = route({}, async ({ service, ensurePlayer, limit, clientAddress }) => {
  await limit(LIMITS.start, await clientAddress(), "shared");
  const player = await ensurePlayer();
  return service.start(player.id);
});
