import { clientKey, fail, json, readJson } from "@/server/http";
import { createGame, rateLimited } from "@/server/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (rateLimited(`create:${clientKey(req)}`, 20, 10 * 60_000)) return fail("rate", "Trop de parties créées. Réessaie dans quelques minutes.", 429);
  const body = await readJson(req);
  const res = await createGame(body.name, body.color);
  if ("error" in res) return fail("name", res.error ?? "Pseudo invalide.");
  return json({ ok: true, ...res });
}
