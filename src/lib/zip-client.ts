"use client";

/**
 * Génération du ZIP dans le navigateur : les photos sont téléchargées
 * directement depuis R2 (URLs signées) — aucun transit par Vercel.
 *
 * Si le navigateur propose la File System Access API (Chrome/Edge),
 * le ZIP s'écrit sur le disque en streaming (pas de limite mémoire).
 * Sinon, il est assemblé en mémoire puis téléchargé.
 */

import { downloadZip } from "client-zip";

declare global {
  interface Window {
    showSaveFilePicker?: (options: {
      suggestedName: string;
    }) => Promise<{ createWritable: () => Promise<WritableStream> }>;
  }
}

export interface EntreeZip {
  name: string;
  url: string;
}

/** Produit un ZIP depuis des URLs signées et le télécharge. */
export async function telechargerZip(
  entrees: EntreeZip[],
  nomFichier: string,
): Promise<void> {
  // Générateur : chaque photo n'est téléchargée qu'au moment où elle
  // entre dans le ZIP (pas de tableau de fetchs parallèles géant).
  async function* sources() {
    for (const e of entrees) {
      yield { name: e.name, input: await fetch(e.url) };
    }
  }
  const fichiers = sources();

  if (window.showSaveFilePicker) {
    const handle = await window.showSaveFilePicker({
      suggestedName: nomFichier,
    });
    const writable = await handle.createWritable();
    const response = await downloadZip(fichiers);
    await response.body!.pipeTo(writable);
    return;
  }

  const response = await downloadZip(fichiers);
  const blob = await response.blob();
  const objet = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objet;
  a.download = nomFichier;
  a.click();
  URL.revokeObjectURL(objet);
}
