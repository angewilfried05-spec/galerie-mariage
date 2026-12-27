/**
 * Logique pure des albums : validation, positions, réordonnancement.
 */

export const MAX_ALBUM_NAME = 80;

export function normalizeAlbumName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function isValidAlbumName(name: string): boolean {
  const n = normalizeAlbumName(name);
  return n.length >= 1 && n.length <= MAX_ALBUM_NAME;
}

/** Position d'un nouvel album : à la fin de la liste. */
export function nextAlbumPosition(positions: number[]): number {
  return positions.length === 0 ? 0 : Math.max(...positions) + 1;
}

/**
 * Déplace l'élément d'index `from` vers l'index `to`.
 * Utilisé par les boutons ↑↓ (mobile d'abord).
 */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length
  ) {
    return items;
  }
  const copie = [...items];
  const [item] = copie.splice(from, 1);
  copie.splice(to, 0, item);
  return copie;
}

/** Transforme une liste ordonnée d'ids en mises à jour de position. */
export function buildReorderUpdates(
  orderedIds: string[],
): { id: string; position: number }[] {
  return orderedIds.map((id, position) => ({ id, position }));
}

/** Albums suggérés au premier lancement. */
export const ALBUMS_SUGGERES = [
  "Préparatifs",
  "Cérémonie",
  "Dot",
  "Famille",
  "Réception",
  "Sélection du photographe",
] as const;
