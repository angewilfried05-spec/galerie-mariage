import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { signerUrlLecture } from "@/lib/r2";
import {
  canDownload,
  downloadVariantFor,
} from "@/lib/authorization";
import { variantKey } from "@/lib/storage";
import { nomEntreeZip } from "@/lib/zip";

const EXPIRATION_ZIP_S = 2 * 60 * 60; // 2 h : un gros album peut être long

/**
 * Liste des URLs signées d'un album pour le ZIP généré côté navigateur.
 * Mariés : originaux. Invités : versions web, si l'option est activée.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSessionInfo();
  const supabase = createServiceClient();

  const { data: reglage } = await supabase
    .from("settings")
    .select("value")
    .eq("key", "guest_can_download")
    .single();
  const guestCanDownload = reglage?.value === true;

  if (!canDownload(session.role, guestCanDownload)) {
    return NextResponse.json({ error: "non_autorise" }, { status: 403 });
  }

  const { id } = await params;
  const { data: album } = await supabase
    .from("albums")
    .select("name")
    .eq("id", id)
    .is("deleted_at", null)
    .single();
  if (!album) {
    return NextResponse.json({ error: "album_inconnu" }, { status: 404 });
  }

  const { data: photos } = await supabase
    .from("photos")
    .select("id, file_name, original_key, web_key, thumb_key")
    .eq("album_id", id)
    .is("deleted_at", null)
    .order("position", { ascending: true });

  const variant = downloadVariantFor(session.role);
  const entrees = await Promise.all(
    (photos ?? []).map(async (p, i) => {
      const base = p.file_name.replace(/\.[a-z0-9]+$/i, "");
      const ext =
        variant === "original"
          ? p.file_name.split(".").pop() ?? "jpg"
          : "webp";
      return {
        name: nomEntreeZip(`${base}.${ext}`, i),
        url: await signerUrlLecture(
          variantKey(
            {
              originalKey: p.original_key,
              webKey: p.web_key,
              thumbKey: p.thumb_key,
            },
            variant,
          ),
          EXPIRATION_ZIP_S,
        ),
      };
    }),
  );

  return NextResponse.json({ album: album.name, photos: entrees });
}
