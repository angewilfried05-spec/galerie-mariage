/**
 * Code d'accès invité : validation de format, hash scrypt, limitation
 * des tentatives. Fonctions pures ou quasi-pures, testées unitairement.
 */

import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

const CODE_REGEX = /^[a-z0-9][a-z0-9 -]{3,62}[a-z0-9]$/;

/** Format accepté : 5-64 caractères, lettres/chiffres/espaces/tirets. */
export function isValidAccessCode(code: string): boolean {
  return CODE_REGEX.test(code);
}

/** Normalisation avant hashage : insensible à la casse et aux espaces en trop. */
export function normalizeAccessCode(code: string): string {
  return code.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

export function hashAccessCode(code: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(normalizeAccessCode(code), salt, 64);
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

export function verifyAccessCode(code: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const hash = scryptSync(normalizeAccessCode(code), parts[1], 64);
  const expected = Buffer.from(parts[2], "hex");
  return hash.length === expected.length && timingSafeEqual(hash, expected);
}

export const MAX_TENTATIVES = 5;
export const FENETRE_BLOCAGE_MS = 15 * 60 * 1000; // 15 minutes
export const DUREE_SESSION_INVITE_MS = 72 * 60 * 60 * 1000; // 72 heures

/**
 * true si `identifier` a déjà échoué MAX_TENTATIVES fois dans la fenêtre.
 * `tentativesEchouees` = timestamps (ms) des tentatives échouées récentes.
 */
export function estBloque(
  tentativesEchouees: number[],
  maintenant: number = Date.now(),
): boolean {
  const seuil = maintenant - FENETRE_BLOCAGE_MS;
  return tentativesEchouees.filter((t) => t > seuil).length >= MAX_TENTATIVES;
}

/** Durée restante de blocage en secondes (0 si non bloqué). */
export function blocageRestantSecondes(
  tentativesEchouees: number[],
  maintenant: number = Date.now(),
): number {
  if (!estBloque(tentativesEchouees, maintenant)) return 0;
  const seuil = maintenant - FENETRE_BLOCAGE_MS;
  const plusAncienne = Math.min(...tentativesEchouees.filter((t) => t > seuil));
  return Math.ceil(
    (plusAncienne + FENETRE_BLOCAGE_MS - maintenant) / 1000,
  );
}
