import Link from "next/link";
import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import FormulaireReglages from "@/components/FormulaireReglages";
import BoutonExport from "@/components/BoutonExport";

export const instant = false;

export default async function Reglages() {
  await connection(); // rendu à la demande : pas de prérendu au build
  const supabase = createServiceClient();
  const { data: settings } = await supabase
    .from("settings")
    .select("key, value")
    .in("key", ["guest_code_hash", "guest_can_download"]);

  const get = (key: string) =>
    settings?.find((s) => s.key === key)?.value;

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/admin" className="text-sm text-brun/50 hover:text-terracotta">
        ← Tableau de bord
      </Link>
      <h2 className="mb-6 mt-2 text-2xl font-semibold text-brun">Réglages</h2>
      <div className="rounded-2xl border border-sable-fonce bg-white/60 p-6">
        <FormulaireReglages
          codeConfigure={typeof get("guest_code_hash") === "string"}
          telechargementInvite={get("guest_can_download") === true}
        />
      </div>
      <div className="mt-4 rounded-2xl border border-sable-fonce bg-white/60 p-6">
        <BoutonExport />
      </div>
    </div>
  );
}
