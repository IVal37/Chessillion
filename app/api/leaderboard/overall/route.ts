import { pageRequest, type LeaderboardView } from "@/lib/game/contracts";
import type { OverallRow } from "@/lib/repositories/types";
import { LIMITS } from "@/lib/server/rate-limit";
import { route } from "@/lib/server/route";

const PAGE_SIZE = 25;

export const GET = route(
  {},
  async (
    { repo, identity, ranked, limit, clientAddress },
    { query },
  ): Promise<LeaderboardView<OverallRow>> => {
    await limit(LIMITS.read, await clientAddress());
    const { page } = pageRequest.parse(query);
    const viewer = await identity();
    const { rows, total } = await repo.overallLeaderboard({
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      viewerId: viewer?.id ?? null,
    });
    return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), ranked };
  },
);
