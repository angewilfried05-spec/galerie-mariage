import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionInfo } from "@/lib/session";
import MotifPagne from "@/components/MotifPagne";

export const instant = false;

export default async function Galerie() {
  await connection(); // rendu à la demande : lecture de la session
  const session = await getSessionInfo();
  if (session.role === "anonyme") redirect("/");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6">
      <MotifPagne className="mb-8 w-full max-w-md" />
      <h1 className="text-3xl font-semibold text-brun">La galerie</h1>
      <p className="mt-2 text-brun/60">
        Les photos arrivent bientôt — étape 5.
      </p>
      <p className="mt-6 rounded-full bg-sable px-4 py-1.5 text-sm text-brun/70">
        Connecté en tant que{" "}
        {session.role === "admin" ? "marié·e (admin)" : "invité·e"}
      </p>
      <MotifPagne className="mt-8 w-full max-w-md" />
    </main>
  );
}
