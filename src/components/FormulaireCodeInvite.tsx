"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function FormulaireCodeInvite() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setChargement(true);
    try {
      const res = await fetch("/api/acces/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (res.ok) {
        router.push("/galerie");
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        setErreur(
          data?.error === "trop_de_tentatives"
            ? "Trop de tentatives. Réessayez dans quelques minutes."
            : "Code invalide ou galerie pas encore ouverte.",
        );
      }
    } catch {
      setErreur("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setChargement(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="w-full space-y-3">
      <input
        type="text"
        inputMode="text"
        autoComplete="off"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Code d'accès invité"
        className="w-full rounded-lg border border-sable-fonce bg-white/80 px-4 py-3 text-center text-lg tracking-widest text-brun placeholder:text-brun/40 focus:border-dore focus:outline-none focus:ring-2 focus:ring-dore/30"
      />
      {erreur && (
        <p className="text-center text-sm text-brique" role="alert">
          {erreur}
        </p>
      )}
      <button
        type="submit"
        disabled={chargement || code.trim().length === 0}
        className="w-full rounded-lg bg-brique px-4 py-3 text-lg font-medium text-ivoire transition hover:bg-terracotta disabled:opacity-50"
      >
        {chargement ? "Vérification…" : "Voir la galerie"}
      </button>
    </form>
  );
}
