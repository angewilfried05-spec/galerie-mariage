import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { supprimerObjets } from "@/lib/r2";
import { seuilPurge } from "@/lib/corbeille";

/**
 * Purge quotidienne (Vercel Cron) :
 *  - photos en corbeille depuis plus de 30 jours → objets R2 + lignes
 *  - sessions invités expirées
 *  - tentatives d'accès de plus de 30 jours
 *  - albums en suppression douce depuis plus de 30 jours
 *
 * Protégée par CRON_SECRET (Vercel envoie Authorization: Bearer <secret>).
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const seuil = seuilPurge();

  const { data: aPurger } = await supabase
    .from("photos")
    .select("id, original_key, web_key, thumb_key")
    .not("deleted_at", "is", null)
    .lt("deleted_at", seuil);

  const cles = (aPurger ?? []).flatMap((p) => [
    p.original_key,
    p.web_key,
    p.thumb_key,
  ]);

  if (cles.length > 0) {
    await supprimerObjets(cles);
  }

  const ids = (aPurger ?? []).map((p) => p.id);
  let supprimees = 0;
  if (ids.length > 0) {
    const { count } = await supabase
      .from("photos")
      .delete({ count: "exact" })
      .in("id", ids);
    supprimees = count ?? 0;
  }

  const maintenant = new Date().toISOString();
  await supabase
    .from("guest_sessions")
    .delete()
    .lt("expires_at", maintenant);
  await supabase
    .from("access_attempts")
    .delete()
    .lt("attempted_at", seuil);
  await supabase
    .from("albums")
    .delete()
    .not("deleted_at", "is", null)
    .lt("deleted_at", seuil);

  return NextResponse.json({ photos_purgees: supprimees });
}
