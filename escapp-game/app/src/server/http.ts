import "server-only";
import { NextResponse } from "next/server";
import { authPlayer, getGame } from "./store";
import type { GameState } from "./state";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(error: string, message: string | undefined, status = 400, extra: Record<string, unknown> = {}) {
  return json({ ok: false, error, message: message ?? "Erreur.", ...extra }, status);
}

export function tokenOf(req: Request): string | null {
  const h = req.headers.get("x-player-token");
  if (h) return h;
  return new URL(req.url).searchParams.get("t");
}

export function clientKey(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

export async function loadAuthed(req: Request, code: string): Promise<{ game: GameState; playerId: string } | Response> {
  const game = await getGame(code);
  if (!game) return fail("not-found", "Cette partie n’existe pas ou a expiré.", 404);
  const playerId = authPlayer(game, tokenOf(req));
  if (!playerId) return fail("unauthorized", "Tu n’es pas (ou plus) dans cette partie.", 401);
  return { game, playerId };
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const text = await req.text();
    if (text.length > 8000) return {};
    return JSON.parse(text);
  } catch {
    return {};
  }
}
