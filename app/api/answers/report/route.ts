import { reportRequest } from "@/lib/game/contracts";
import { LIMITS } from "@/lib/server/rate-limit";
import { route } from "@/lib/server/route";

export const POST = route(
  { body: reportRequest },
  async ({ service, requirePlayer, limit }, { body }) => {
    const player = await requirePlayer();
    await limit(LIMITS.report, player.id, "shared");
    await service.report(player.id, body.attemptId, body.text);
  },
);
