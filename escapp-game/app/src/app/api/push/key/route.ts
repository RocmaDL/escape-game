import { json } from "@/server/http";
import { vapidPublicKey } from "@/server/push";

export const dynamic = "force-dynamic";

export async function GET() {
  return json({ ok: true, key: vapidPublicKey() });
}
