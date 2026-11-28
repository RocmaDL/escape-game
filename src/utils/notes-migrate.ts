import type { NotionBlock } from "../types/escape-game";

// Anciennes versions du carnet : les listes étaient des lignes « - texte » dans un
// paragraphe, et les encadrés commençaient par un emoji saisi à la main.
const LEADING_EMOJI = /^(?:💡|📝|⚠️|ℹ️|🔑)\s*/u;
const BULLET_LINE = /^\s*[-*]\s+(.*)$/;

/** Convertit les anciens blocs en blocs actuels. Renvoie le même tableau s’il n’y a rien à changer. */
export function migrateLegacyBlocks(blocks: NotionBlock[]): NotionBlock[] {
  let changed = false;
  const out: NotionBlock[] = [];

  for (const block of blocks) {
    if (block.type === "callout" && LEADING_EMOJI.test(block.content)) {
      changed = true;
      out.push({ ...block, content: block.content.replace(LEADING_EMOJI, "") });
      continue;
    }

    if (block.type === "paragraph" && block.content.split("\n").some((l) => BULLET_LINE.test(l))) {
      changed = true;
      let part = 0;
      let pending: string[] = [];
      const flush = () => {
        if (pending.length) {
          out.push({ id: `${block.id}-${part++}`, type: "paragraph", content: pending.join("\n") });
          pending = [];
        }
      };
      for (const line of block.content.split("\n")) {
        const m = BULLET_LINE.exec(line);
        if (m) {
          flush();
          out.push({ id: `${block.id}-${part++}`, type: "bullet", content: m[1] });
        } else if (line.trim()) {
          pending.push(line);
        }
      }
      flush();
      continue;
    }

    out.push(block);
  }

  return changed ? out : blocks;
}
