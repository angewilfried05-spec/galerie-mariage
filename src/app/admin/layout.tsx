import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import BoutonDeconnexion from "@/components/BoutonDeconnexion";

// Pages protégées : rendu à la demande (lecture de la session).
export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection(); // pas de prérendu au build : session lue à la requête
  const { profile } = await requireAdmin();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-sable-fonce bg-white/70 px-4 py-3 backdrop-blur">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-dore-fonce">
            Administration
          </p>
          <h1 className="text-lg font-semibold text-brun">
            Wilfried &amp; Dolores
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {profile.display_name && (
            <span className="hidden text-sm text-brun/60 sm:inline">
              {profile.display_name}
            </span>
          )}
          <BoutonDeconnexion />
        </div>
      </header>
      <main className="flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
