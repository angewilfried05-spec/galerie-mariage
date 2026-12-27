/**
 * Helpers purs pour les objets R2 : clés, noms de fichiers, types acceptés.
 */

import type { PhotoVariant } from "./authorization";

export const ACCEPTED_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

/** Types que le navigateur sait réencoder en WebP (canvas). */
export const CONVERTIBLE_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function isAcceptedImage(mimeType: string): boolean {
  return ACCEPTED_MIME_TYPES.has(mimeType.toLowerCase());
}

export function isConvertible(mimeType: string): boolean {
  return CONVERTIBLE_MIME_TYPES.has(mimeType.toLowerCase());
}

export function extensionFromMimeType(mimeType: string): string {
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/heic": "heic",
    "image/heif": "heif",
  };
  return map[mimeType.toLowerCase()] ?? "bin";
}

/**
 * Nom de fichier sûr : minuscules, sans accents, sans espaces.
 * "Ma Photo Été.JPG" → "ma-photo-ete.jpg"
 */
export function sanitizeFileName(name: string): string {
  const cleaned = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
  return cleaned || "photo";
}

export interface ObjectKeys {
  originalKey: string;
  webKey: string;
  thumbKey: string;
}

/** Clés R2 des trois versions d'une photo. */
export function buildObjectKeys(
  albumId: string,
  photoId: string,
  originalExt: string,
): ObjectKeys {
  const ext = originalExt.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const base = `albums/${albumId}/photos/${photoId}`;
  return {
    originalKey: `${base}/original.${ext}`,
    webKey: `${base}/web.webp`,
    thumbKey: `${base}/thumb.webp`,
  };
}

export function variantKey(keys: ObjectKeys, variant: PhotoVariant): string {
  switch (variant) {
    case "original":
      return keys.originalKey;
    case "web":
      return keys.webKey;
    case "thumb":
      return keys.thumbKey;
  }
}
