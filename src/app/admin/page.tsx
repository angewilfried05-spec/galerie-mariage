const sections = [
  {
    titre: "Albums",
    description: "Préparatifs, Cérémonie, Dot, Famille, Réception — à créer et réordonner.",
    etape: "Étape 3",
  },
  {
    titre: "Envoi de photos",
    description: "Glisser-déposer par lots, progression, reprise en cas de coupure.",
    etape: "Étape 4",
  },
  {
    titre: "Corbeille",
    description: "Photos supprimées, restaurables pendant 30 jours.",
    etape: "Étape 7",
  },
  {
    titre: "Réglages",
    description: "Code d'accès invité, autorisation de téléchargement, export complet.",
    etape: "Étapes 2 et 8",
  },
];

export default function AdminAccueil() {
  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-4 text-2xl font-semibold text-brun">Tableau de bord</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <div
            key={s.titre}
            className="rounded-2xl border border-sable-fonce bg-white/60 p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-brun">{s.titre}</h3>
              <span className="rounded-full bg-sable px-2 py-0.5 text-xs text-brun/60">
                {s.etape}
              </span>
            </div>
            <p className="mt-2 text-sm text-brun/70">{s.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
