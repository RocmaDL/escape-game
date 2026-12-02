import { clientKey, fail, json } from "@/server/http";
import { getGame, publicInfo, rateLimited } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: RouteContext<"/api/games/[code]">) {
  const { code } = await ctx.params;
  if (rateLimited(`lookup:${clientKey(req)}`, 60, 60_000)) return fail("rate", "Trop d’essais de code de partie. Patiente une minute.", 429);
  const game = await getGame(code);
  if (!game) return fail("not-found", "Aucune partie avec ce code. Vérifie le code ou le lien.", 404);
  return json({ ok: true, ...publicInfo(game) });
}
