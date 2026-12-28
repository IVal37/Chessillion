import { route } from "@/lib/server/route";

export const GET = route({}, async ({ service }) => {
  const { number, date } = await service.todaysChallenge();
  return { number, date };
});
