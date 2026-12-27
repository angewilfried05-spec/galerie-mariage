import { describe, expect, it } from "vitest";
import {
  cleDedupe,
  decouperEnLots,
  dimensionsCible,
  estEnviable,
  raisonRefus,
  TAILLE_THUMB_MAX,
  TAILLE_WEB_MAX,
} from "@/lib/upload";

describe("dimensionsCible", () => {
  it("réduit en conservant le ratio", () => {
    expect(dimensionsCible(6000, 4000, TAILLE_WEB_MAX)).toEqual({
      width: 1920,
      height: 1280,
    });
    expect(dimensionsCible(4000, 6000, TAILLE_THUMB_MAX)).toEqual({
      width: 267,
      height: 400,
    });
  });

  it("n'agrandit jamais", () => {
    expect(dimensionsCible(300, 200, TAILLE_WEB_MAX)).toEqual({
      width: 300,
      height: 200,
    });
  });

  it("garde au moins 1 px", () => {
    const d = dimensionsCible(1, 10000, 400);
    expect(d.width).toBe(1);
    expect(d.height).toBe(400);
  });
});

describe("cleDedupe", () => {
  it("combine nom nettoyé et taille", () => {
    expect(cleDedupe("IMG_0001.JPG", 12345)).toBe("img_0001.jpg:12345");
    expect(cleDedupe("Ma Photo.JPG", 100)).toBe("ma-photo.jpg:100");
  });

  it("distingue deux fichiers de même nom", () => {
    expect(cleDedupe("a.jpg", 100)).not.toBe(cleDedupe("a.jpg", 200));
  });
});

describe("estEnviable / raisonRefus", () => {
  it("accepte jpg/png/webp", () => {
    for (const mime of ["image/jpeg", "image/png", "image/webp"]) {
      expect(estEnviable(mime)).toBe(true);
      expect(raisonRefus(mime)).toBeNull();
    }
  });

  it("refuse HEIC (non convertible par le navigateur)", () => {
    expect(estEnviable("image/heic")).toBe(false);
    expect(raisonRefus("image/heic")).toBe("conversion_impossible");
  });

  it("refuse les non-images", () => {
    expect(raisonRefus("application/pdf")).toBe("type_non_accepte");
    expect(raisonRefus("video/mp4")).toBe("type_non_accepte");
  });
});

describe("decouperEnLots", () => {
  it("découpe en lots de taille fixe", () => {
    expect(decouperEnLots([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(decouperEnLots([], 10)).toEqual([]);
  });
});
