import { pageRequest, type LeaderboardView } from "@/lib/game/contracts";
import type { DailyRow } from "@/lib/repositories/types";
import { LIMITS } from "@/lib/server/rate-limit";
import { route } from "@/lib/server/route";

const PAGE_SIZE = 25;

export const GET = route(
  {},
  async (
    { repo, service, identity, ranked, limit, clientAddress },
    { query },
  ): Promise<LeaderboardView<DailyRow>> => {
    await limit(LIMITS.read, await clientAddress());
    const { page } = pageRequest.parse(query);
    const [challenge, viewer] = await Promise.all([service.todaysChallenge(), identity()]);
    const { rows, total } = await repo.dailyLeaderboard(challenge.id, {
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      viewerId: viewer?.id ?? null,
    });
    return {
      rows,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      ranked,
      challenge: { number: challenge.number, date: challenge.date },
    };
  },
);
