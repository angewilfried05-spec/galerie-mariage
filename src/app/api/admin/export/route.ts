import { NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { signerUrlLecture } from "@/lib/r2";
import { cheminEntreeExport } from "@/lib/zip";

const EXPIRATION_EXPORT_S = 2 * 60 * 60;

/**
 * Export complet des ORIGINAUX (sauvegarde) — réservé aux mariés.
 * Renvoie la liste des URLs signées ; le ZIP est assemblé dans le
 * navigateur (streaming disque si File System Access API disponible).
 */
export async function GET() {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { data: photos } = await supabase
    .from("photos")
    .select("id, file_name, original_key, position, albums(name, position)")
    .is("deleted_at", null)
    .order("position", { ascending: true });

  type AlbumJoint = { name: string; position: number };
  const infoAlbum = (brut: unknown): AlbumJoint => {
    const a = brut as AlbumJoint | AlbumJoint[] | null;
    const obj = Array.isArray(a) ? a[0] : a;
    return { name: obj?.name ?? "sans-album", position: obj?.position ?? 0 };
  };

  // Tri : position de l'album, puis position de la photo dans l'album.
  const tries = (photos ?? [])
    .map((p) => ({ ...p, album: infoAlbum(p.albums) }))
    .sort(
      (a, b) =>
        a.album.position - b.album.position || a.position - b.position,
    );

  // Numérotation par album.
  const compteurs = new Map<string, number>();
  const entrees = await Promise.all(
    tries.map(async (p) => {
      const album = p.album.name;
      const i = compteurs.get(album) ?? 0;
      compteurs.set(album, i + 1);
      return {
        name: cheminEntreeExport(album, p.file_name, i),
        url: await signerUrlLecture(p.original_key, EXPIRATION_EXPORT_S),
      };
    }),
  );

  return NextResponse.json({ total: entrees.length, photos: entrees });
}
