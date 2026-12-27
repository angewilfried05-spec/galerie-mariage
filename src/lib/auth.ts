import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Renvoie l'utilisateur connecté s'il a le rôle admin, sinon null.
 * Vérifie le rôle dans `profiles` — la présence d'une session ne suffit pas.
 */
export async function getAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return null;
  return { user, profile };
}

/** À appeler en tête des pages/route handlers réservés aux mariés. */
export async function requireAdmin() {
  const admin = await getAdminUser();
  if (!admin) redirect("/connexion");
  return admin;
}
