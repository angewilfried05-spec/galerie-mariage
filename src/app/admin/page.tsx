import Link from "next/link";

const sections: { titre: string; description: string; etape: string; lien: string | null }[] = [
  {
    titre: "Albums",
    description: "Préparatifs, Cérémonie, Dot, Famille, Réception — à créer et réordonner.",
    etape: "Étape 3 ✔",
    lien: "/admin/albums",
  },
  {
    titre: "Envoi de photos",
    description: "Glisser-déposer par lots, progression, reprise en cas de coupure.",
    etape: "Étape 4 ✔",
    lien: "/admin/envoi",
  },
  {
    titre: "Corbeille",
    description: "Photos supprimées, restaurables pendant 30 jours.",
    etape: "Étape 7 ✔",
    lien: "/admin/corbeille",
  },
  {
    titre: "Réglages",
    description: "Code d'accès invité, autorisation de téléchargement, export complet.",
    etape: "Étape 2 ✔",
    lien: "/admin/reglages",
  },
];

export default function AdminAccueil() {
  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-4 text-2xl font-semibold text-brun">Tableau de bord</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((s) => {
          const carte = (
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-brun">{s.titre}</h3>
              <span className="rounded-full bg-sable px-2 py-0.5 text-xs text-brun/60">
                {s.etape}
              </span>
            </div>
          );
          return (
            <div
              key={s.titre}
              className="rounded-2xl border border-sable-fonce bg-white/60 p-5"
            >
              {s.lien ? (
                <Link href={s.lien} className="block hover:opacity-80">
                  {carte}
                </Link>
              ) : (
                carte
              )}
              <p className="mt-2 text-sm text-brun/70">{s.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
