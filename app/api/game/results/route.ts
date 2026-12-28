import { resultsRequest } from "@/lib/game/contracts";
import { route } from "@/lib/server/route";

export const GET = route({}, async ({ service, requirePlayer }, { query }) => {
  const { date } = resultsRequest.parse(query);
  const player = await requirePlayer();
  return service.results(player.id, date);
});
