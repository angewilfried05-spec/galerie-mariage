"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import MotifPagne from "@/components/MotifPagne";

export default function Connexion() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function connecter(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setChargement(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: motDePasse,
      });
      if (error) {
        setErreur("Identifiants incorrects.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch (e) {
      console.error("[connexion]", e);
      setErreur("Connexion impossible. Réessayez.");
    } finally {
      setChargement(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-12">
      <MotifPagne className="mb-8 w-full max-w-sm" />
      <div className="w-full max-w-sm rounded-2xl border border-sable-fonce bg-white/60 p-6 shadow-sm">
        <h1 className="mb-1 text-center text-2xl font-semibold text-brun">
          Espace des mariés
        </h1>
        <p className="mb-6 text-center text-sm text-brun/60">
          Connexion administrateur
        </p>
        <form onSubmit={connecter} className="space-y-3">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Adresse e-mail"
            className="w-full rounded-lg border border-sable-fonce bg-white/80 px-4 py-3 text-brun placeholder:text-brun/40 focus:border-dore focus:outline-none focus:ring-2 focus:ring-dore/30"
          />
          <input
            type="password"
            required
            autoComplete="current-password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            placeholder="Mot de passe"
            className="w-full rounded-lg border border-sable-fonce bg-white/80 px-4 py-3 text-brun placeholder:text-brun/40 focus:border-dore focus:outline-none focus:ring-2 focus:ring-dore/30"
          />
          {erreur && (
            <p className="text-center text-sm text-brique" role="alert">
              {erreur}
            </p>
          )}
          <button
            type="submit"
            disabled={chargement}
            className="w-full rounded-lg bg-brique px-4 py-3 font-medium text-ivoire transition hover:bg-terracotta disabled:opacity-50"
          >
            {chargement ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </div>
      <MotifPagne className="mt-8 w-full max-w-sm" />
    </main>
  );
}
