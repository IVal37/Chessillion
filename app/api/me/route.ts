import type { MeView } from "@/lib/game/contracts";
import { route } from "@/lib/server/route";

export const GET = route({}, async ({ mode, repo, identity }): Promise<MeView> => {
  const who = await identity();
  if (!who) return { mode, player: null };
  const { displayName } = await repo.ensurePlayer(who.id);
  return { mode, player: { displayName, isGuest: who.isGuest, email: who.email } };
});
