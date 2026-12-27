import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { canDownload } from "@/lib/authorization";
import MotifPagne from "@/components/MotifPagne";
import GalerieClient from "@/components/GalerieClient";

export const instant = false;

export default async function Galerie() {
  await connection();
  const session = await getSessionInfo();
  if (session.role === "anonyme") redirect("/");

  const supabase = createServiceClient();
  const [albums, reglages] = await Promise.all([
    supabase
      .from("albums")
      .select("id, name, position, photos(count)")
      .is("deleted_at", null)
      .is("photos.deleted_at", null)
      .order("position", { ascending: true }),
    supabase
      .from("settings")
      .select("key, value")
      .in("key", ["guest_can_download", "slideshow_interval_ms"]),
  ]);

  const valeur = (key: string) =>
    reglages.data?.find((s) => s.key === key)?.value;
  const guestCanDownload = valeur("guest_can_download") === true;
  const intervalle =
    typeof valeur("slideshow_interval_ms") === "number"
      ? (valeur("slideshow_interval_ms") as number)
      : 5000;

  return (
    <main className="min-h-dvh px-4 pb-10">
      <header className="mx-auto max-w-5xl pt-6 text-center">
        <MotifPagne className="mx-auto w-full max-w-xs" />
        <h1 className="mt-2 text-2xl font-semibold text-brun">
          Wilfried <span className="text-terracotta">&amp;</span> Dolores
        </h1>
      </header>

      <div className="mx-auto max-w-5xl">
        {(albums.data ?? []).length === 0 ? (
          <p className="py-24 text-center text-brun/50">
            Les photos arrivent bientôt.
          </p>
        ) : (
          <GalerieClient
            role={session.role}
            peutTelecharger={canDownload(session.role, guestCanDownload)}
            intervalleDiaporama={intervalle}
            albums={albums.data ?? []}
          />
        )}
      </div>
    </main>
  );
}
