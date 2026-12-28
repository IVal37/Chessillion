import { route } from "@/lib/server/route";

export const GET = route({}, async ({ service, identity }) => {
  const player = await identity();
  return { session: player ? await service.current(player.id) : null };
});
