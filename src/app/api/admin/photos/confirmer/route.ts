import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import {
  buildObjectKeys,
  extensionFromMimeType,
  sanitizeFileName,
} from "@/lib/storage";
import { nextAlbumPosition } from "@/lib/albums";

/**
 * Confirme un envoi terminé : crée la ligne `photos`.
 * Les clés R2 sont recalculées côté serveur (jamais fournies par le client).
 */
export async function POST(request: NextRequest) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const { albumId, photoId, fileName, mimeType, bytes, width, height, takenAt } =
    body ?? {};
  if (
    typeof albumId !== "string" ||
    typeof photoId !== "string" ||
    typeof fileName !== "string" ||
    typeof mimeType !== "string"
  ) {
    return NextResponse.json({ error: "format_invalide" }, { status: 400 });
  }

  const fileNamePropre = sanitizeFileName(fileName);
  const taille = Number(bytes) || 0;
  const supabase = createServiceClient();

  // Dédoublonnage : si déjà confirmé (ex. double clic / reprise), ne rien faire.
  const { data: deja } = await supabase
    .from("photos")
    .select("id")
    .eq("album_id", albumId)
    .eq("file_name", fileNamePropre)
    .eq("bytes", taille)
    .is("deleted_at", null)
    .limit(1);

  if (deja && deja.length > 0) {
    return NextResponse.json({ ok: true, doublon: true });
  }

  const { data: positions } = await supabase
    .from("photos")
    .select("position")
    .eq("album_id", albumId);

  const keys = buildObjectKeys(
    albumId,
    photoId,
    extensionFromMimeType(mimeType),
  );

  const { error } = await supabase.from("photos").insert({
    id: photoId,
    album_id: albumId,
    position: nextAlbumPosition((positions ?? []).map((p) => p.position)),
    file_name: fileNamePropre,
    original_key: keys.originalKey,
    web_key: keys.webKey,
    thumb_key: keys.thumbKey,
    width: Number(width) || null,
    height: Number(height) || null,
    bytes: taille,
    taken_at: typeof takenAt === "string" ? takenAt : null,
    uploaded_by: session.userId ?? null,
  });

  if (error) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
