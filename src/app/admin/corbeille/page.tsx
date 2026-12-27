import Link from "next/link";
import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { signerUrlLecture } from "@/lib/r2";
import { joursRestants } from "@/lib/corbeille";
import GestionCorbeille, { type PhotoCorbeille } from "@/components/GestionCorbeille";

export const instant = false;

export default async function Corbeille() {
  await connection();
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("photos")
    .select("id, file_name, deleted_at, thumb_key, albums(name)")
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });

  const photos: PhotoCorbeille[] = await Promise.all(
    (data ?? []).map(async (p) => {
      const albums = p.albums as { name: string } | { name: string }[] | null;
      const nom = Array.isArray(albums) ? albums[0]?.name : albums?.name;
      return {
        id: p.id,
        file_name: p.file_name,
        album: nom ?? "—",
        jours_restants: joursRestants(p.deleted_at!),
        thumb_url: await signerUrlLecture(p.thumb_key, 15 * 60),
      };
    }),
  );

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin" className="text-sm text-brun/50 hover:text-terracotta">
        ← Tableau de bord
      </Link>
      <h2 className="mb-2 mt-2 text-2xl font-semibold text-brun">Corbeille</h2>
      <p className="mb-6 text-sm text-brun/60">
        Les photos sont conservées 30 jours puis supprimées définitivement
        (purge automatique quotidienne).
      </p>
      <GestionCorbeille photos={photos} />
    </div>
  );
}
