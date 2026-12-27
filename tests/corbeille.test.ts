import { describe, expect, it } from "vitest";
import {
  DUREE_CORBEILLE_JOURS,
  estAPurger,
  joursRestants,
  seuilPurge,
} from "@/lib/corbeille";

const MS_JOUR = 24 * 60 * 60 * 1000;
const maintenant = Date.parse("2026-09-01T12:00:00Z");

describe("joursRestants", () => {
  it("30 jours juste après suppression, 0 au dernier jour", () => {
    const hier = new Date(maintenant - MS_JOUR).toISOString();
    expect(joursRestants(hier, maintenant)).toBe(29);

    const dernierJour = new Date(
      maintenant - (DUREE_CORBEILLE_JOURS - 0.5) * MS_JOUR,
    ).toISOString();
    expect(joursRestants(dernierJour, maintenant)).toBe(0);
  });

  it("négatif après la fenêtre", () => {
    const tresVieux = new Date(
      maintenant - (DUREE_CORBEILLE_JOURS + 2) * MS_JOUR,
    ).toISOString();
    expect(joursRestants(tresVieux, maintenant)).toBeLessThan(0);
  });
});

describe("estAPurger / seuilPurge", () => {
  it("purge seulement au-delà de 30 jours", () => {
    const recent = new Date(maintenant - 10 * MS_JOUR).toISOString();
    const ancien = new Date(maintenant - 31 * MS_JOUR).toISOString();
    expect(estAPurger(recent, maintenant)).toBe(false);
    expect(estAPurger(ancien, maintenant)).toBe(true);
  });

  it("le seuil ISO correspond à 30 jours en arrière", () => {
    const seuil = new Date(seuilPurge(maintenant)).getTime();
    expect(maintenant - seuil).toBe(DUREE_CORBEILLE_JOURS * MS_JOUR);
  });
});
