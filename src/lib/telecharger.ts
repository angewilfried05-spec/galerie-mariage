"use client";

/** Force le téléchargement d'un fichier via une URL signée. */
export async function telechargerFichier(
  url: string,
  nom: string,
): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("telechargement");
  const blob = await res.blob();
  const objet = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objet;
  a.download = nom;
  a.click();
  URL.revokeObjectURL(objet);
}
