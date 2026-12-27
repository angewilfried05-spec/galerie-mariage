import Link from "next/link";
import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import GestionAlbums from "@/components/GestionAlbums";

export const instant = false;

export default async function Albums() {
  await connection();
  const supabase = createServiceClient();
  const { data: albums } = await supabase
    .from("albums")
    .select("id, name, position, created_at, photos(count)")
    .is("deleted_at", null)
    .is("photos.deleted_at", null)
    .order("position", { ascending: true });

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/admin" className="text-sm text-brun/50 hover:text-terracotta">
        ← Tableau de bord
      </Link>
      <h2 className="mb-6 mt-2 text-2xl font-semibold text-brun">Albums</h2>
      <GestionAlbums albumsInitiaux={albums ?? []} />
    </div>
  );
}
