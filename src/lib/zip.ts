/**
 * Helpers purs pour les exports ZIP : nommage des fichiers.
 */

import { sanitizeFileName } from "./storage";

/** Nom du fichier ZIP pour un album : "La Dot" → "la-dot.zip". */
export function nomZipAlbum(albumName: string): string {
  return `${sanitizeFileName(albumName)}.zip`;
}

/** Nom du fichier ZIP pour l'export complet. */
export function nomZipExport(): string {
  const date = new Date().toISOString().slice(0, 10);
  return `mariage-originaux-${date}.zip`;
}

/**
 * Nom d'entrée dans le ZIP : préfixe numérique pour garder l'ordre
 * de l'album et éviter les collisions de noms.
 * "IMG_0001.JPG", index 4 → "0005-img_0001.jpg"
 */
export function nomEntreeZip(fileName: string, index: number): string {
  return `${String(index + 1).padStart(4, "0")}-${sanitizeFileName(fileName)}`;
}

/**
 * Chemin d'une entrée dans l'export complet : rangée par album.
 * ("La Dot", "IMG_1.JPG", 2) → "la-dot/0003-img_1.jpg"
 */
export function cheminEntreeExport(
  albumName: string,
  fileName: string,
  indexDansAlbum: number,
): string {
  return `${sanitizeFileName(albumName)}/${nomEntreeZip(fileName, indexDansAlbum)}`;
}
