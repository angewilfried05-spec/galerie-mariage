import Link from "next/link";
import MotifPagne from "@/components/MotifPagne";
import FormulaireCodeInvite from "@/components/FormulaireCodeInvite";

export default function Accueil() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-12">
      <MotifPagne className="mb-8 w-full max-w-md" />

      <div className="w-full max-w-md text-center">
        <p className="mb-2 text-sm uppercase tracking-[0.3em] text-dore-fonce">
          Mariage traditionnel
        </p>
        <h1 className="text-4xl font-semibold text-brun sm:text-5xl">
          Wilfried <span className="text-terracotta">&amp;</span> Dolores
        </h1>
        <p className="mt-3 text-brun/70">
          15 août 2026 — Soungassi, Dimbokro
        </p>

        <div className="mt-10 rounded-2xl border border-sable-fonce bg-white/60 p-6 shadow-sm backdrop-blur">
          <FormulaireCodeInvite />
        </div>
      </div>

      <MotifPagne className="mt-8 w-full max-w-md" />

      <Link
        href="/connexion"
        className="mt-10 text-xs text-brun/40 underline-offset-2 hover:text-brun/70 hover:underline"
      >
        Espace des mariés
      </Link>
    </main>
  );
}
