import { z } from "zod";
import { displayNameSchema } from "@/lib/auth/names";
import { LIMITS } from "@/lib/server/rate-limit";
import { route } from "@/lib/server/route";

export const POST = route(
  { body: z.object({ displayName: displayNameSchema }) },
  async ({ repo, requirePlayer, limit }, { body }) => {
    const player = await requirePlayer();
    await limit(LIMITS.rename, player.id, "shared");
    const { displayName } = await repo.renamePlayer(player.id, body.displayName);
    return { displayName };
  },
);
