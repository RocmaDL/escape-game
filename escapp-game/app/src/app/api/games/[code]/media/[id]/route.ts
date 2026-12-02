import { existsSync, statSync, createReadStream } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { allowedMedia } from "@/server/engine";
import { fail, loadAuthed } from "@/server/http";
import { renderMedia } from "@/server/media";

export const dynamic = "force-dynamic";

// Médias privés : un fichier n’est servi que si la pièce qui le contient a été livrée.
// Ordre : fichier produit (media/out, images fixes des vidéos en premier) → illustration SVG de secours (server/media.ts).
const OUT = path.join(process.cwd(), "media", "out");
const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp4": "video/mp4", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav", ".vtt": "text/vtt; charset=utf-8" };

function findFile(name: string): string | null {
  const safe = name.replace(/[^a-z0-9:_-]/gi, "");
  const [kind, id] = safe.includes(":") ? safe.split(":") : ["", safe];
  const cands =
    kind === "video" ? [path.join(OUT, "video", `${id}.mp4`)]
    : kind === "vtt" ? [path.join(OUT, "video", `${id}.vtt`)]
    : kind === "audio" ? [".m4a", ".mp3", ".wav"].map((e) => path.join(OUT, "audio", `${id}${e}`))
    : // Images fixes tirées des vidéos (media/out/video/stills) d’abord, puis les images seules.
      [path.join(OUT, "video", "stills", `${id}.webp`), ...[".webp", ".png", ".jpg"].map((e) => path.join(OUT, `${id}${e}`))];
  return cands.find((f) => existsSync(/*turbopackIgnore: true*/ f)) ?? null;
}

export async function GET(req: Request, ctx: RouteContext<"/api/games/[code]/media/[id]">) {
  const { code, id } = await ctx.params;
  const auth = await loadAuthed(req, code);
  if (auth instanceof Response) return auth;
  const name = decodeURIComponent(id).replace(/\.(svg|png|mp4|m4a)$/, "");
  const [kind, ref] = name.includes(":") ? name.split(":") : ["", name];
  const allowed = kind ? !!auth.game.delivered[ref] : allowedMedia(auth.game).has(name);
  if (!allowed) return fail("locked", "Pas encore.", 403);

  const file = findFile(name);
  if (file) {
    const st = statSync(/*turbopackIgnore: true*/ file);
    const size = st.size;
    const type = TYPES[path.extname(file)] ?? "application/octet-stream";
    const etag = `W/"${Math.round(st.mtimeMs).toString(16)}-${size.toString(16)}"`;
    const range = req.headers.get("range");
    const base = {
      "Content-Type": type,
      "Cache-Control": "private, no-cache",
      "Accept-Ranges": "bytes",
      ETag: etag,
      "Last-Modified": st.mtime.toUTCString(),
    };
    if (!range && req.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers: base });
    }
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      const start = m?.[1] ? Number(m[1]) : 0;
      const end = m?.[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      const stream = Readable.toWeb(createReadStream(/*turbopackIgnore: true*/ file, { start, end })) as ReadableStream;
      return new Response(stream, { status: 206, headers: { ...base, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
    }
    return new Response(Readable.toWeb(createReadStream(/*turbopackIgnore: true*/ file)) as ReadableStream, { headers: { ...base, "Content-Length": String(size) } });
  }
  if (kind) return fail("not-found", "Média introuvable.", 404);
  const svg = renderMedia(name);
  if (!svg) return fail("not-found", "Média introuvable.", 404);
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "private, no-cache", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" },
  });
}
