/**
 * Logique pure de la visionneuse : navigation circulaire.
 */

/** Index suivant avec rebouclage (swipe, flèches, diaporama). */
export function indexSuivant(
  index: number,
  delta: number,
  total: number,
): number {
  if (total <= 0) return 0;
  return (((index + delta) % total) + total) % total;
}

/** true si un geste de balayage horizontal est assez ample pour naviguer. */
export function estBalayage(deltaX: number, deltaY: number): boolean {
  return Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5;
}
