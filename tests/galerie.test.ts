import { describe, expect, it } from "vitest";
import { estBalayage, indexSuivant } from "@/lib/galerie";

describe("indexSuivant", () => {
  it("avance et recule normalement", () => {
    expect(indexSuivant(0, 1, 10)).toBe(1);
    expect(indexSuivant(5, -1, 10)).toBe(4);
  });

  it("reboucle aux extrémités", () => {
    expect(indexSuivant(9, 1, 10)).toBe(0);
    expect(indexSuivant(0, -1, 10)).toBe(9);
    expect(indexSuivant(0, -1, 1)).toBe(0);
  });

  it("supporte les deltas plus grands que la liste", () => {
    expect(indexSuivant(2, 11, 10)).toBe(3);
    expect(indexSuivant(2, -11, 10)).toBe(1);
  });

  it("liste vide → 0", () => {
    expect(indexSuivant(0, 1, 0)).toBe(0);
  });
});

describe("estBalayage", () => {
  it("reconnaît un balayage horizontal franc", () => {
    expect(estBalayage(80, 10)).toBe(true);
    expect(estBalayage(-120, -30)).toBe(true);
  });

  it("ignore les gestes trop courts ou verticaux", () => {
    expect(estBalayage(30, 5)).toBe(false);
    expect(estBalayage(60, 100)).toBe(false);
    expect(estBalayage(0, 0)).toBe(false);
  });
});
