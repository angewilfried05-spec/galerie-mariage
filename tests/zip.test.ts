import { describe, expect, it } from "vitest";
import { cheminEntreeExport, nomEntreeZip, nomZipAlbum } from "@/lib/zip";

describe("nomZipAlbum", () => {
  it("produit un nom de fichier sûr", () => {
    expect(nomZipAlbum("La Dot")).toBe("la-dot.zip");
    expect(nomZipAlbum("Sélection du photographe")).toBe(
      "selection-du-photographe.zip",
    );
    expect(nomZipAlbum("Réception")).toBe("reception.zip");
  });
});

describe("nomEntreeZip", () => {
  it("préfixe l'index pour garder l'ordre", () => {
    expect(nomEntreeZip("IMG_0001.JPG", 0)).toBe("0001-img_0001.jpg");
    expect(nomEntreeZip("photo.webp", 41)).toBe("0042-photo.webp");
  });

  it("nettoie les noms compliqués", () => {
    expect(nomEntreeZip("Ma Photo Été.PNG", 4)).toBe(
      "0005-ma-photo-ete.png",
    );
  });
});

describe("cheminEntreeExport", () => {
  it("range par album avec numérotation", () => {
    expect(cheminEntreeExport("La Dot", "IMG_1.JPG", 2)).toBe(
      "la-dot/0003-img_1.jpg",
    );
    expect(cheminEntreeExport("Cérémonie", "a.jpg", 0)).toBe(
      "ceremonie/0001-a.jpg",
    );
  });
});
