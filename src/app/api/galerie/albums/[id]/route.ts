import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { signerUrlLecture } from "@/lib/r2";
import { canViewGallery } from "@/lib/authorization";

/**
 * Photos d'un album avec URLs signées (miniature + web).
 * Signature côté serveur uniquement, vérification de session d'abord.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSessionInfo();
  if (!canViewGallery(session.role)) {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = createServiceClient();
  const { data: photos, error } = await supabase
    .from("photos")
    .select(
      "id, file_name, width, height, taken_at, web_key, thumb_key, original_key",
    )
    .eq("album_id", id)
    .is("deleted_at", null)
    .order("position", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }

  const signees = await Promise.all(
    (photos ?? []).map(async (p) => ({
      id: p.id,
      file_name: p.file_name,
      width: p.width,
      height: p.height,
      taken_at: p.taken_at,
      thumb_url: await signerUrlLecture(p.thumb_key),
      web_url: await signerUrlLecture(p.web_key),
    })),
  );

  return NextResponse.json({ photos: signees });
}
