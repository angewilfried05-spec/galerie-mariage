import { describe, expect, it } from "vitest";
import {
  blocageRestantSecondes,
  estBloque,
  FENETRE_BLOCAGE_MS,
  hashAccessCode,
  isValidAccessCode,
  MAX_TENTATIVES,
  normalizeAccessCode,
  verifyAccessCode,
} from "@/lib/invite";

describe("format du code invité", () => {
  it("accepte les codes raisonnables", () => {
    expect(isValidAccessCode("soungassi-2026")).toBe(true);
    expect(isValidAccessCode("fete de famille")).toBe(true);
    expect(isValidAccessCode("abcde")).toBe(true);
  });

  it("refuse les codes trop courts ou invalides", () => {
    expect(isValidAccessCode("abcd")).toBe(false);
    expect(isValidAccessCode("")).toBe(false);
    expect(isValidAccessCode("-tiret")).toBe(false);
    expect(isValidAccessCode("code!!")).toBe(false);
    expect(isValidAccessCode("a".repeat(70))).toBe(false);
  });
});

describe("normalisation", () => {
  it("insensible à la casse et aux espaces en trop", () => {
    expect(normalizeAccessCode("  Soungassi  2026 ")).toBe("soungassi 2026");
    expect(normalizeAccessCode("CODE")).toBe("code");
  });
});

describe("hash scrypt", () => {
  it("vérifie le bon code quelle que soit la casse", () => {
    const hash = hashAccessCode("Soungassi-2026");
    expect(verifyAccessCode("soungassi-2026", hash)).toBe(true);
    expect(verifyAccessCode("SOUNGASSI 2026", hash)).toBe(false); // espace ≠ tiret
    expect(verifyAccessCode("  soungassi-2026  ", hash)).toBe(true);
  });

  it("rejette un mauvais code ou un hash corrompu", () => {
    const hash = hashAccessCode("bon-code");
    expect(verifyAccessCode("mauvais-code", hash)).toBe(false);
    expect(verifyAccessCode("bon-code", "invalide")).toBe(false);
    expect(verifyAccessCode("bon-code", "")).toBe(false);
  });

  it("deux hashs du même code sont différents (sel aléatoire)", () => {
    expect(hashAccessCode("meme-code")).not.toBe(hashAccessCode("meme-code"));
  });
});

describe("limitation des tentatives", () => {
  const maintenant = 1_000_000_000_000;

  it("bloque après MAX_TENTATIVES échecs dans la fenêtre", () => {
    const tentatives = Array.from(
      { length: MAX_TENTATIVES },
      (_, i) => maintenant - i * 60_000,
    );
    expect(estBloque(tentatives, maintenant)).toBe(true);
  });

  it("ne bloque pas en dessous du seuil", () => {
    const tentatives = Array.from(
      { length: MAX_TENTATIVES - 1 },
      (_, i) => maintenant - i * 60_000,
    );
    expect(estBloque(tentatives, maintenant)).toBe(false);
    expect(blocageRestantSecondes(tentatives, maintenant)).toBe(0);
  });

  it("ignore les tentatives hors de la fenêtre", () => {
    const tentatives = Array.from(
      { length: MAX_TENTATIVES },
      (_, i) => maintenant - FENETRE_BLOCAGE_MS - (i + 1) * 60_000,
    );
    expect(estBloque(tentatives, maintenant)).toBe(false);
  });

  it("calcule le temps de blocage restant", () => {
    const tentatives = Array.from(
      { length: MAX_TENTATIVES },
      () => maintenant - 60_000, // échecs il y a 1 minute
    );
    const restant = blocageRestantSecondes(tentatives, maintenant);
    expect(restant).toBeGreaterThan(0);
    expect(restant).toBeLessThanOrEqual(FENETRE_BLOCAGE_MS / 1000);
  });
});
