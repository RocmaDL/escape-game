import QRCode from "qrcode";
import { fail } from "@/server/http";
import { getGame } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: RouteContext<"/api/games/[code]/qr">) {
  const { code } = await ctx.params;
  const game = await getGame(code);
  if (!game) return fail("not-found", "Partie inconnue.", 404);
  const origin = new URL(req.url).origin;
  const svg = await QRCode.toString(`${origin}/p/${game.code}`, { type: "svg", margin: 1, color: { dark: "#000000", light: "#ffffff" } });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
}
