import { fail, json, loadAuthed, readJson } from "@/server/http";
import { addPushSub, removePushSub } from "@/server/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/games/[code]/push">) {
  const { code } = await ctx.params;
  const auth = await loadAuthed(req, code);
  if (auth instanceof Response) return auth;
  const body = await readJson(req);
  const sub = body.subscription as { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | undefined;
  if (!sub?.endpoint || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return fail("bad", "Abonnement invalide.");
  await addPushSub(auth.game.code, auth.playerId, { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/games/[code]/push">) {
  const { code } = await ctx.params;
  const auth = await loadAuthed(req, code);
  if (auth instanceof Response) return auth;
  await removePushSub(auth.game.code, auth.playerId);
  return json({ ok: true });
}
