import { clientKey, fail, json, readJson } from "@/server/http";
import { getGame, joinGame, rateLimited } from "@/server/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/games/[code]/join">) {
  const { code } = await ctx.params;
  if (rateLimited(`join:${clientKey(req)}`, 30, 60_000)) return fail("rate", "Trop de tentatives. Patiente une minute.", 429);
  const game = getGame(code);
  if (!game) return fail("not-found", "Aucune partie avec ce code.", 404);
  const body = await readJson(req);
  const res = joinGame(game, body.name, body.color);
  if ("error" in res) return fail(String(res.error), res.message, res.error === "full" ? 409 : 400, "suggestion" in res ? { suggestion: res.suggestion } : {});
  return json({ ok: true, ...res });
}
