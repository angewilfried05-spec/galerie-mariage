import { describe, expect, it } from "vitest";
import {
  buildObjectKeys,
  extensionFromMimeType,
  isAcceptedImage,
  isConvertible,
  sanitizeFileName,
  variantKey,
} from "@/lib/storage";

describe("sanitizeFileName", () => {
  it("normalise accents, espaces et casse", () => {
    expect(sanitizeFileName("Ma Photo Été.JPG")).toBe("ma-photo-ete.jpg");
    expect(sanitizeFileName("IMG_0001.PNG")).toBe("img_0001.png");
    expect(sanitizeFileName("famille & amis.jpeg")).toBe("famille-amis.jpeg");
  });

  it("évite les noms vides ou dangereux", () => {
    expect(sanitizeFileName("")).toBe("photo");
    expect(sanitizeFileName("!!!")).toBe("photo");
    expect(sanitizeFileName("../../etc/passwd")).toBe("etc-passwd");
  });
});

describe("types MIME", () => {
  it("accepte les formats photo courants", () => {
    for (const mime of ["image/jpeg", "image/png", "image/webp", "image/heic"]) {
      expect(isAcceptedImage(mime)).toBe(true);
    }
  });

  it("refuse les autres types", () => {
    expect(isAcceptedImage("application/pdf")).toBe(false);
    expect(isAcceptedImage("image/svg+xml")).toBe(false);
    expect(isAcceptedImage("video/mp4")).toBe(false);
  });

  it("sait quels types sont convertibles en WebP par le navigateur", () => {
    expect(isConvertible("image/jpeg")).toBe(true);
    expect(isConvertible("image/heic")).toBe(false);
  });

  it("déduit l'extension du type MIME", () => {
    expect(extensionFromMimeType("image/jpeg")).toBe("jpg");
    expect(extensionFromMimeType("image/heic")).toBe("heic");
    expect(extensionFromMimeType("inconnu")).toBe("bin");
  });
});

describe("clés R2", () => {
  it("construit les trois clés sous le préfixe de l'album", () => {
    const keys = buildObjectKeys("album-1", "photo-9", "JPG");
    expect(keys.originalKey).toBe("albums/album-1/photos/photo-9/original.jpg");
    expect(keys.webKey).toBe("albums/album-1/photos/photo-9/web.webp");
    expect(keys.thumbKey).toBe("albums/album-1/photos/photo-9/thumb.webp");
  });

  it("variantKey renvoie la bonne clé", () => {
    const keys = buildObjectKeys("a", "p", "png");
    expect(variantKey(keys, "original")).toBe(keys.originalKey);
    expect(variantKey(keys, "web")).toBe(keys.webKey);
    expect(variantKey(keys, "thumb")).toBe(keys.thumbKey);
  });
});
