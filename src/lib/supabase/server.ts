import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { publicEnv, serverEnv } from "@/lib/env";

/**
 * Client Supabase lié à la session de l'utilisateur (cookies).
 * Réservé aux server components et route handlers.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    publicEnv.supabaseUrl(),
    publicEnv.supabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Appelé depuis un Server Component : la session est
            // rafraîchie par le middleware.
          }
        },
      },
    },
  );
}

/**
 * Client avec la clé service_role : contourne la RLS.
 * À utiliser UNIQUEMENT après vérification manuelle des droits
 * (session admin ou cookie invité). Jamais exposé au navigateur.
 */
export function createServiceClient() {
  return createSupabaseClient(
    publicEnv.supabaseUrl(),
    serverEnv.supabaseServiceRoleKey(),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
