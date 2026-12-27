"use client";

/**
 * Génération des dérivés DANS le navigateur (canvas) :
 *  - version web  ~1920px max, WebP
 *  - miniature    ~400px max,  WebP
 *
 * Le réencodage canvas supprime automatiquement les métadonnées EXIF,
 * dont le GPS : les versions partagées ne contiennent aucune
 * information de localisation. L'original est envoyé tel quel.
 */

import {
  dimensionsCible,
  TAILLE_THUMB_MAX,
  TAILLE_WEB_MAX,
} from "./upload";

export interface Derives {
  web: Blob;
  thumb: Blob;
  width: number;
  height: number;
}

async function redimensionner(
  bitmap: ImageBitmap,
  maxDim: number,
  qualite: number,
): Promise<Blob> {
  const { width, height } = dimensionsCible(
    bitmap.width,
    bitmap.height,
    maxDim,
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_indisponible");
  ctx.drawImage(bitmap, 0, 0, width, height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("encodage_webp"))),
      "image/webp",
      qualite,
    ),
  );
}

export async function genererDerives(file: File): Promise<Derives> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image", // respecte l'orientation EXIF
  });
  try {
    const [web, thumb] = await Promise.all([
      redimensionner(bitmap, TAILLE_WEB_MAX, 0.82),
      redimensionner(bitmap, TAILLE_THUMB_MAX, 0.78),
    ]);
    return { web, thumb, width: bitmap.width, height: bitmap.height };
  } finally {
    bitmap.close();
  }
}
