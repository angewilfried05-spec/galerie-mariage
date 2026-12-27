import Link from "next/link";
import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import ZoneEnvoi from "@/components/ZoneEnvoi";

export const instant = false;

export default async function Envoi() {
  await connection();
  const supabase = createServiceClient();
  const { data: albums } = await supabase
    .from("albums")
    .select("id, name")
    .is("deleted_at", null)
    .order("position", { ascending: true });

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/admin" className="text-sm text-brun/50 hover:text-terracotta">
        ← Tableau de bord
      </Link>
      <h2 className="mb-2 mt-2 text-2xl font-semibold text-brun">
        Envoyer des photos
      </h2>
      <p className="mb-6 text-sm text-brun/60">
        L&apos;original est conservé intact ; les versions web et miniatures
        (sans données de localisation) sont générées dans votre navigateur.
      </p>
      <ZoneEnvoi albums={albums ?? []} />
    </div>
  );
}
