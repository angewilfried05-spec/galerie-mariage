/**
 * Logique pure de la corbeille : fenêtre de restauration de 30 jours.
 */

export const DUREE_CORBEILLE_JOURS = 30;
const MS_PAR_JOUR = 24 * 60 * 60 * 1000;

/**
 * Jours restants avant purge (0 = dernière journée, négatif = à purger).
 */
export function joursRestants(
  deletedAt: string | Date,
  maintenant: number = Date.now(),
): number {
  const suppression = new Date(deletedAt).getTime();
  const ecoule = (maintenant - suppression) / MS_PAR_JOUR;
  return Math.floor(DUREE_CORBEILLE_JOURS - ecoule);
}

/** true si l'élément doit être purgé définitivement. */
export function estAPurger(
  deletedAt: string | Date,
  maintenant: number = Date.now(),
): boolean {
  return joursRestants(deletedAt, maintenant) < 0;
}

/** Timestamp ISO du seuil de purge (deleted_at plus ancien que). */
export function seuilPurge(maintenant: number = Date.now()): string {
  return new Date(
    maintenant - DUREE_CORBEILLE_JOURS * MS_PAR_JOUR,
  ).toISOString();
}
