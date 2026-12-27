import { describe, expect, it } from "vitest";
import {
  canAccessTrash,
  canAccessVariant,
  canDownload,
  canManageAlbums,
  canManageSettings,
  canUploadPhotos,
  canViewGallery,
  downloadVariantFor,
  type Role,
} from "@/lib/authorization";

const roles: Role[] = ["admin", "invite", "anonyme"];

describe("droits d'accès — matrice complète", () => {
  it("seuls admin et invités voient la galerie", () => {
    expect(canViewGallery("admin")).toBe(true);
    expect(canViewGallery("invite")).toBe(true);
    expect(canViewGallery("anonyme")).toBe(false);
  });

  it("l'original est réservé aux mariés, web/miniature accessibles aux invités", () => {
    for (const role of roles) {
      expect(canAccessVariant(role, "original")).toBe(role === "admin");
      expect(canAccessVariant(role, "web")).toBe(role !== "anonyme");
      expect(canAccessVariant(role, "thumb")).toBe(role !== "anonyme");
    }
  });

  it("gestion albums/envoi/corbeille/réglages : admin uniquement", () => {
    for (const role of roles) {
      const attendu = role === "admin";
      expect(canManageAlbums(role)).toBe(attendu);
      expect(canUploadPhotos(role)).toBe(attendu);
      expect(canAccessTrash(role)).toBe(attendu);
      expect(canManageSettings(role)).toBe(attendu);
    }
  });

  it("un anonyme ne peut rien faire", () => {
    expect(canDownload("anonyme", true)).toBe(false);
    expect(canDownload("anonyme", false)).toBe(false);
  });

  it("téléchargement invité : dépend de l'option", () => {
    expect(canDownload("invite", true)).toBe(true);
    expect(canDownload("invite", false)).toBe(false);
    expect(canDownload("admin", false)).toBe(true);
    expect(canDownload("admin", true)).toBe(true);
  });

  it("les invités téléchargent la version web, les mariés l'original", () => {
    expect(downloadVariantFor("admin")).toBe("original");
    expect(downloadVariantFor("invite")).toBe("web");
    expect(downloadVariantFor("anonyme")).toBe("web");
  });
});
