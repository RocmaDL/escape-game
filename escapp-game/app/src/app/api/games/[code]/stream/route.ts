import { loadAuthed } from "@/server/http";
import { subscribe } from "@/server/store";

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
        controller.enqueue(enc.encode(`event: ${event}\ndata: ${data}\n\n`));
      };
      controller.enqueue(enc.encode(`retry: 1500\n\n`));
      cleanup = subscribe(auth.game, auth.playerId, send);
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
