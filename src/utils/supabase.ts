import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Les deux variables sont publiques par conception (clé « anon ») : seules
// la diffusion et la présence temps réel sont utilisées, aucune table.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase a renommé la clé « anon » en « publishable » : on accepte les deux noms.
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

/** Renvoie le client Realtime, ou null si le multijoueur n’est pas configuré. */
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  if (!client) {
    client = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 20 } },
    });
  }
  return client;
}

export const isCollabConfigured = Boolean(url && anonKey);
