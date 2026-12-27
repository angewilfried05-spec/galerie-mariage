import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { isValidAlbumName, normalizeAlbumName } from "@/lib/albums";

/** Renommer un album. */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const name = normalizeAlbumName(
    typeof body?.name === "string" ? body.name : "",
  );
  if (!isValidAlbumName(name)) {
    return NextResponse.json({ error: "nom_invalide" }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { error } = await supabase
    .from("albums")
    .update({ name })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

/**
 * Supprimer un album : ses photos partent en corbeille
 * (deleted_at) plutôt que d'être détruites.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = createServiceClient();

  const { error: errPhotos } = await supabase
    .from("photos")
    .update({ deleted_at: new Date().toISOString() })
    .eq("album_id", id)
    .is("deleted_at", null);

  if (errPhotos) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }

  const { error } = await supabase.from("albums").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
