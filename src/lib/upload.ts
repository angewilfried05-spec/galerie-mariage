/**
 * Logique pure du pipeline d'envoi : dimensions des dérivés,
 * dédoublonnage, découpage en lots.
 */

import { isAcceptedImage, isConvertible, sanitizeFileName } from "./storage";

export const TAILLE_WEB_MAX = 1920;
export const TAILLE_THUMB_MAX = 400;
export const TAILLE_LOT_PREPARATION = 50;

/** Dimensions cibles en conservant le ratio (jamais d'agrandissement). */
export function dimensionsCible(
  width: number,
  height: number,
  maxDim: number,
): { width: number; height: number } {
  const ratio = Math.min(1, maxDim / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/**
 * Clé de dédoublonnage : nom de fichier nettoyé + taille.
 * Deux fichiers différents avec même nom et même taille sont rares ;
 * suffisant pour ignorer un fichier déjà envoyé à l'identique.
 */
export function cleDedupe(fileName: string, bytes: number): string {
  return `${sanitizeFileName(fileName)}:${bytes}`;
}

/**
 * Un fichier est enviable si c'est une image acceptée ET convertible
 * par le navigateur (sinon on ne peut pas générer les dérivés WebP).
 */
export function estEnviable(mimeType: string): boolean {
  return isAcceptedImage(mimeType) && isConvertible(mimeType);
}

/** Pourquoi un fichier est refusé, ou null s'il est enviable. */
export function raisonRefus(mimeType: string): string | null {
  if (!isAcceptedImage(mimeType)) return "type_non_accepte";
  if (!isConvertible(mimeType)) return "conversion_impossible";
  return null;
}

/** Découpe un tableau en lots de taille fixe. */
export function decouperEnLots<T>(items: T[], taille: number): T[][] {
  const lots: T[][] = [];
  for (let i = 0; i < items.length; i += taille) {
    lots.push(items.slice(i, i + taille));
  }
  return lots;
}
