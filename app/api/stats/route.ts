import type { StatsView } from "@/lib/game/contracts";
import { route } from "@/lib/server/route";

export const GET = route(
  {},
  async ({ service, repo, identity, ranked }): Promise<{ stats: StatsView | null }> => {
    const player = await identity();
    if (!player) return { stats: null };
    const [{ displayName }, stats] = await Promise.all([
      repo.ensurePlayer(player.id),
      service.stats(player.id),
    ]);
    return { stats: { ...stats, displayName, ranked } };
  },
);
