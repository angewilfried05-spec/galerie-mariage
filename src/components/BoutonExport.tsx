"use client";

import { useState } from "react";
import { nomZipExport } from "@/lib/zip";
import { telechargerZip } from "@/lib/zip-client";

/**
 * Export complet des originaux : ZIP assemblé dans le navigateur,
 * écrit en streaming sur le disque quand le navigateur le permet.
 */
export default function BoutonExport() {
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function exporter() {
    setEnCours(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/export");
      if (!res.ok) throw new Error();
      const { total, photos } = await res.json();
      if (total === 0) {
        setMessage("Aucune photo à exporter.");
        return;
      }
      setMessage(`Préparation de ${total} fichier(s)…`);
      await telechargerZip(photos, nomZipExport());
      setMessage("Export terminé.");
    } catch {
      setMessage(
        "Export impossible. Sur un gros volume, utilisez Chrome ou Edge sur ordinateur.",
      );
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-brun">Sauvegarde complète</h3>
      <p className="text-sm text-brun/60">
        Télécharge un ZIP de tous les <strong>originaux</strong>, rangés par
        album. Sur Chrome/Edge, le fichier s&apos;écrit directement sur le
        disque (recommandé pour un gros volume).
      </p>
      <button
        onClick={exporter}
        disabled={enCours}
        className="rounded-lg bg-brique px-4 py-2.5 font-medium text-ivoire transition hover:bg-terracotta disabled:opacity-50"
      >
        {enCours ? "Export en cours…" : "Exporter tous les originaux"}
      </button>
      {message && (
        <p className="text-sm text-brun/70" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
