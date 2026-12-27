import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { signerUrlLecture, supprimerObjets } from "@/lib/r2";
import { joursRestants } from "@/lib/corbeille";

/** Photos en corbeille (avec miniature signée pour l'aperçu). */
export async function GET() {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { data: photos } = await supabase
    .from("photos")
    .select(
      "id, file_name, deleted_at, thumb_key, albums(name)",
    )
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });

  const liste = await Promise.all(
    (photos ?? []).map(async (p) => {
      const albums = p.albums as { name: string } | { name: string }[] | null;
      const nom = Array.isArray(albums) ? albums[0]?.name : albums?.name;
      return {
        id: p.id,
        file_name: p.file_name,
        album: nom ?? "—",
        deleted_at: p.deleted_at,
        jours_restants: joursRestants(p.deleted_at!),
        thumb_url: await signerUrlLecture(p.thumb_key, 15 * 60),
      };
    }),
  );

  return NextResponse.json({ photos: liste });
}

/** Actions sur la corbeille : restaurer ou supprimer définitivement. */
export async function POST(request: NextRequest) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const action = body?.action;
  const photoIds: unknown = body?.photoIds;
  if (
    (action !== "restaurer" && action !== "supprimer") ||
    !Array.isArray(photoIds) ||
    photoIds.some((id) => typeof id !== "string")
  ) {
    return NextResponse.json({ error: "format_invalide" }, { status: 400 });
  }

  const supabase = createServiceClient();
  const ids = photoIds as string[];

  if (action === "restaurer") {
    // Récupère les albums concernés pour les réactiver si besoin.
    const { data: photos } = await supabase
      .from("photos")
      .select("album_id")
      .in("id", ids)
      .not("deleted_at", "is", null);

    await supabase
      .from("photos")
      .update({ deleted_at: null })
      .in("id", ids)
      .not("deleted_at", "is", null);

    const albumIds = [...new Set((photos ?? []).map((p) => p.album_id))];
    if (albumIds.length > 0) {
      await supabase
        .from("albums")
        .update({ deleted_at: null })
        .in("id", albumIds)
        .not("deleted_at", "is", null);
    }
    return NextResponse.json({ ok: true });
  }

  // Suppression définitive : objets R2 puis lignes.
  const { data: photos } = await supabase
    .from("photos")
    .select("id, original_key, web_key, thumb_key")
    .in("id", ids)
    .not("deleted_at", "is", null);

  const cles = (photos ?? []).flatMap((p) => [
    p.original_key,
    p.web_key,
    p.thumb_key,
  ]);
  if (cles.length > 0) {
    try {
      await supprimerObjets(cles);
    } catch {
      return NextResponse.json(
        { error: "suppression_r2_echouee" },
        { status: 502 },
      );
    }
  }

  await supabase
    .from("photos")
    .delete()
    .in("id", ids)
    .not("deleted_at", "is", null);

  return NextResponse.json({ ok: true, supprimes: cles.length / 3 });
}
