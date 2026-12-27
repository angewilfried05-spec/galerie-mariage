"use client";

import { useState } from "react";

interface Props {
  codeConfigure: boolean;
  telechargementInvite: boolean;
}

export default function FormulaireReglages({
  codeConfigure,
  telechargementInvite,
}: Props) {
  const [code, setCode] = useState("");
  const [download, setDownload] = useState(telechargementInvite);
  const [message, setMessage] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  async function post(payload: object): Promise<boolean> {
    const res = await fetch("/api/admin/parametres", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  }

  async function changerCode(e: React.FormEvent) {
    e.preventDefault();
    setChargement(true);
    setMessage(null);
    const ok = await post({ action: "set_guest_code", code });
    setMessage(ok ? "Code invité mis à jour." : "Code invalide (5 caractères minimum).");
    if (ok) setCode("");
    setChargement(false);
  }

  async function basculerTelechargement(enabled: boolean) {
    setDownload(enabled);
    setMessage(null);
    const ok = await post({ action: "set_guest_download", enabled });
    if (!ok) {
      setDownload(!enabled);
      setMessage("Erreur lors de la mise à jour.");
    }
  }

  return (
    <div className="space-y-6">
      {/* ── Code d'accès invité ─────────────────────────────── */}
      <form onSubmit={changerCode} className="space-y-3">
        <h3 className="font-semibold text-brun">Code d’accès invité</h3>
        <p className="text-sm text-brun/60">
          {codeConfigure
            ? "Un code est déjà configuré — saisissez-en un nouveau pour le remplacer."
            : "Aucun code configuré : les invités ne peuvent pas encore entrer."}
        </p>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Nouveau code (ex. : soungassi-2026)"
          className="w-full rounded-lg border border-sable-fonce bg-white/80 px-4 py-3 text-brun placeholder:text-brun/40 focus:border-dore focus:outline-none focus:ring-2 focus:ring-dore/30"
        />
        <button
          type="submit"
          disabled={chargement || code.trim().length < 5}
          className="rounded-lg bg-brique px-4 py-2.5 font-medium text-ivoire transition hover:bg-terracotta disabled:opacity-50"
        >
          {chargement ? "Enregistrement…" : "Enregistrer le code"}
        </button>
      </form>

      {/* ── Téléchargement invités ──────────────────────────── */}
      <div className="space-y-2">
        <h3 className="font-semibold text-brun">Téléchargement invités</h3>
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={download}
            onChange={(e) => basculerTelechargement(e.target.checked)}
            className="h-5 w-5 accent-terracotta"
          />
          <span className="text-sm text-brun/80">
            Autoriser les invités à télécharger les photos (version web,
            sans données de localisation)
          </span>
        </label>
      </div>

      {message && (
        <p className="rounded-lg bg-sable px-4 py-2 text-sm text-brun" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
