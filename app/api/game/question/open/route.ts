import { openQuestionRequest } from "@/lib/game/contracts";
import { LIMITS } from "@/lib/server/rate-limit";
import { route } from "@/lib/server/route";

export const POST = route(
  { body: openQuestionRequest },
  async ({ service, requirePlayer, limit }, { body }) => {
    const player = await requirePlayer();
    await limit(LIMITS.play, player.id);
    return service.openQuestion(player.id, body.sessionId, body.index);
  },
);
