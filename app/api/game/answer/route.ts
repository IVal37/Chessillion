import { answerRequest } from "@/lib/game/contracts";
import { LIMITS } from "@/lib/server/rate-limit";
import { route } from "@/lib/server/route";

export const POST = route(
  { body: answerRequest },
  async ({ service, requirePlayer, limit }, { body }) => {
    const player = await requirePlayer();
    await limit(LIMITS.play, player.id);
    return service.answer(player.id, body);
  },
);
