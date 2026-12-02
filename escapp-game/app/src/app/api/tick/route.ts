import { timingSafeEqual } from "node:crypto";
import { json, fail } from "@/server/http";
import { dbDueCodes, remoteEnabled } from "@/server/db";
import { mutate } from "@/server/store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Appelée chaque minute par pg_cron + pg_net (Supabase) : fait avancer les parties dont un
// événement est échu même quand tous les écrans sont fermés, pour que les notifications partent.
// Protégée par AFW_TICK_SECRET (en-tête x-afw-tick).
function authorized(req: Request) {
  const want = process.env.AFW_TICK_SECRET;
  const got = req.headers.get("x-afw-tick") ?? "";
  if (!want || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export async function POST(req: Request) {
  if (!remoteEnabled) return fail("local", "Inutile en mode local (horloge interne).", 404);
  if (!authorized(req)) return fail("unauthorized", "Jeton absent ou invalide.", 401);
  const codes = await dbDueCodes();
  const done = await Promise.allSettled(codes.map((c) => mutate(c, () => {})));
  return json({ ok: true, due: codes.length, advanced: done.filter((d) => d.status === "fulfilled").length });
}
