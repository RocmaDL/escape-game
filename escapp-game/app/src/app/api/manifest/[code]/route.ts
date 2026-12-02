import { baseManifest } from "@/shared/manifest";

export const dynamic = "force-dynamic";

/**
 * Manifeste propre à une partie (audit 08, §1) : `start_url` = /p/<code>?app=1, plus
 * `moi=<id du joueur>` quand il a déjà rejoint. Sur iPhone, Safari et l’appli installée ne
 * partagent pas leur stockage : l’appli rouvre donc la partie et reprend la place du joueur
 * (GameRoot, reprise automatique d’une place déconnectée). L’id du joueur n’est pas un secret
 * (il figure dans les infos publiques de la partie) ; le jeton, lui, ne passe jamais par ici.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/manifest/[code]">) {
  const { code: raw } = await ctx.params;
  const code = raw.toUpperCase();
  const moi = new URL(req.url).searchParams.get("moi") ?? "";
  if (!/^[A-Z0-9]{6}$/.test(code)) return new Response("Code invalide", { status: 404 });
  const q = new URLSearchParams({ app: "1" });
  if (/^[\w-]{1,40}$/.test(moi)) q.set("moi", moi);
  return new Response(JSON.stringify(baseManifest(`/p/${code}?${q.toString()}`)), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
