import { loadAuthed } from "@/server/http";
import { openStream } from "@/server/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request, ctx: RouteContext<"/api/games/[code]/stream">) {
  const { code } = await ctx.params;
  const auth = await loadAuthed(req, code);
  if (auth instanceof Response) return auth;
  const enc = new TextEncoder();
  let cleanup: (() => void) | null = null;
  let hb: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: string) => {
        try {
          controller.enqueue(enc.encode(`event: ${event}\ndata: ${data}\n\n`));
        } catch {
          /* flux fermé */
        }
      };
      controller.enqueue(enc.encode(`retry: 1500\n\n`));
      const ac = new AbortController();
      req.signal.addEventListener("abort", () => ac.abort());
      const stop = openStream(auth.game, auth.playerId, send, ac.signal, (maxDuration - 20) * 1000, () => {
        // Le serveur ferme le flux avant la limite de la fonction : le client se reconnecte.
        if (hb) clearInterval(hb);
        try {
          controller.close();
        } catch {
          /* déjà fermé */
        }
      });
      cleanup = () => {
        ac.abort();
        stop();
      };
      hb = setInterval(() => {
        try {
          controller.enqueue(enc.encode(`: ping ${Date.now()}\n\n`));
        } catch {
          /* fermé */
        }
      }, 15000);
      req.signal.addEventListener("abort", () => {
        if (hb) clearInterval(hb);
        cleanup?.();
        try {
          controller.close();
        } catch {
          /* déjà fermé */
        }
      });
    },
    cancel() {
      if (hb) clearInterval(hb);
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
