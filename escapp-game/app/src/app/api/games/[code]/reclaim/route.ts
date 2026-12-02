import { clientKey, fail, json, readJson } from "@/server/http";
import { rateLimited, reclaimSeat } from "@/server/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/games/[code]/reclaim">) {
  const { code } = await ctx.params;
  if (rateLimited(`reclaim:${clientKey(req)}`, 20, 60_000)) return fail("rate", "Trop de tentatives.", 429);
  const body = await readJson(req);
  const res = await reclaimSeat(code, String(body.playerId ?? ""));
  if (!res) return fail("not-found", "Aucune partie avec ce code.", 404);
  if ("error" in res) return fail(String(res.error), res.message, 409);
  return json({ ok: true, ...res });
}
