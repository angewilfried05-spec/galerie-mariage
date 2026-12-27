import { describe, expect, it } from "vitest";
import {
  buildReorderUpdates,
  isValidAlbumName,
  moveItem,
  nextAlbumPosition,
  normalizeAlbumName,
} from "@/lib/albums";

describe("noms d'album", () => {
  it("normalise les espaces", () => {
    expect(normalizeAlbumName("  La   Dot  ")).toBe("La Dot");
  });

  it("valide les noms corrects, refuse les extrêmes", () => {
    expect(isValidAlbumName("Cérémonie")).toBe(true);
    expect(isValidAlbumName("")).toBe(false);
    expect(isValidAlbumName("   ")).toBe(false);
    expect(isValidAlbumName("a".repeat(81))).toBe(false);
    expect(isValidAlbumName("a".repeat(80))).toBe(true);
  });
});

describe("positions", () => {
  it("le premier album prend la position 0", () => {
    expect(nextAlbumPosition([])).toBe(0);
  });

  it("un nouvel album va en fin de liste", () => {
    expect(nextAlbumPosition([0, 1, 2])).toBe(3);
    expect(nextAlbumPosition([3, 7])).toBe(8); // trous tolérés
  });
});

describe("moveItem", () => {
  const liste = ["a", "b", "c", "d"];

  it("déplace vers le haut et le bas", () => {
    expect(moveItem(liste, 2, 1)).toEqual(["a", "c", "b", "d"]);
    expect(moveItem(liste, 0, 2)).toEqual(["b", "c", "a", "d"]);
  });

  it("ignore les déplacements invalides", () => {
    expect(moveItem(liste, 0, 0)).toEqual(liste);
    expect(moveItem(liste, -1, 1)).toEqual(liste);
    expect(moveItem(liste, 1, 9)).toEqual(liste);
  });

  it("ne mute pas le tableau d'origine", () => {
    moveItem(liste, 1, 2);
    expect(liste).toEqual(["a", "b", "c", "d"]);
  });
});

describe("buildReorderUpdates", () => {
  it("attribue les positions dans l'ordre reçu", () => {
    expect(buildReorderUpdates(["x", "y", "z"])).toEqual([
      { id: "x", position: 0 },
      { id: "y", position: 1 },
      { id: "z", position: 2 },
    ]);
  });
});
