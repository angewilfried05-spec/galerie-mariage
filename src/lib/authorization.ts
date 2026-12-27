/**
 * Matrice des droits d'accès de la galerie.
 * Fonctions pures : testées unitairement, utilisées par les route handlers.
 */

export type Role = "admin" | "invite" | "anonyme";

export type PhotoVariant = "original" | "web" | "thumb";

/** Voir la galerie (grille, plein écran, diaporama). */
export function canViewGallery(role: Role): boolean {
  return role === "admin" || role === "invite";
}

/** Accéder à une version d'une photo. L'original est réservé aux mariés. */
export function canAccessVariant(role: Role, variant: PhotoVariant): boolean {
  if (variant === "original") return role === "admin";
  return canViewGallery(role);
}

/** Créer, renommer, réordonner ou supprimer des albums. */
export function canManageAlbums(role: Role): boolean {
  return role === "admin";
}

/** Envoyer des photos. */
export function canUploadPhotos(role: Role): boolean {
  return role === "admin";
}

/** Voir et gérer la corbeille (restauration, purge). */
export function canAccessTrash(role: Role): boolean {
  return role === "admin";
}

/** Modifier le code invité, les options, l'export complet. */
export function canManageSettings(role: Role): boolean {
  return role === "admin";
}

/**
 * Télécharger une photo ou un album (ZIP).
 * Invités : uniquement si l'option `guest_can_download` est activée.
 */
export function canDownload(role: Role, guestCanDownload: boolean): boolean {
  if (role === "admin") return true;
  return role === "invite" && guestCanDownload;
}

/** Version servie lors d'un téléchargement : original pour les mariés, web pour les invités. */
export function downloadVariantFor(role: Role): PhotoVariant {
  return role === "admin" ? "original" : "web";
}
