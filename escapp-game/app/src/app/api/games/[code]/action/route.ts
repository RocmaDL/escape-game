import { fail, json, loadAuthed, readJson } from "@/server/http";
import { act } from "@/server/store";
import type { ClientAction } from "@/shared/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/games/[code]/action">) {
  const { code } = await ctx.params;
  const auth = await loadAuthed(req, code);
  if (auth instanceof Response) return auth;
  const body = (await readJson(req)) as unknown as ClientAction;
  if (!body || typeof body.type !== "string") return fail("bad", "Action invalide.");
  const res = await act(auth.game.code, auth.playerId, body);
  return json(res, res.ok ? 200 : res.error === "not-player" ? 401 : 200);
}
