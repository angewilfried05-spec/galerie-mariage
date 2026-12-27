"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/authorization";
import { nomZipAlbum } from "@/lib/zip";
import { telechargerZip } from "@/lib/zip-client";
import Visionneuse, { type PhotoGalerie } from "./Visionneuse";

interface AlbumUi {
  id: string;
  name: string;
  photos: { count: number }[];
}

interface Props {
  role: Role;
  peutTelecharger: boolean;
  intervalleDiaporama: number;
  albums: AlbumUi[];
}

export default function GalerieClient({
  role,
  peutTelecharger,
  intervalleDiaporama,
  albums,
}: Props) {
  const [albumActif, setAlbumActif] = useState<string | null>(
    albums[0]?.id ?? null,
  );
  const [photos, setPhotos] = useState<PhotoGalerie[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [indexVisionneuse, setIndexVisionneuse] = useState<number | null>(null);
  const [favoris, setFavoris] = useState<Set<string>>(new Set());
  const [filtreFavoris, setFiltreFavoris] = useState(false);
  const [zipEnCours, setZipEnCours] = useState(false);
  const cache = useRef<Map<string, PhotoGalerie[]>>(new Map());

  const charger = useCallback((albumId: string, forcer = false) => {
    const dejaCharge = cache.current.get(albumId);
    if (!forcer && dejaCharge) {
      setPhotos(dejaCharge);
      return;
    }
    setChargement(true);
    setErreur(null);
    fetch(`/api/galerie/albums/${albumId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        cache.current.set(albumId, data.photos);
        setPhotos(data.photos);
      })
      .catch(() => setErreur("Chargement impossible. Réessayez."))
      .finally(() => setChargement(false));
  }, []);

  useEffect(() => {
    if (albumActif) charger(albumActif);
  }, [albumActif, charger]);

  // Favoris de la session courante
  useEffect(() => {
    fetch("/api/favoris")
      .then((r) => (r.ok ? r.json() : { photoIds: [] }))
      .then((data) => setFavoris(new Set(data.photoIds)))
      .catch(() => {});
  }, []);

  async function basculerFavori(photoId: string) {
    const res = await fetch("/api/favoris", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId }),
    });
    if (!res.ok) return;
    const { favori } = await res.json();
    setFavoris((prev) => {
      const suivant = new Set(prev);
      if (favori) suivant.add(photoId);
      else suivant.delete(photoId);
      return suivant;
    });
  }

  async function supprimerPhoto(photo: PhotoGalerie) {
    if (
      !window.confirm(
        `Mettre « ${photo.file_name} » à la corbeille ? Restaurable 30 jours.`,
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/photos/${photo.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setErreur("Suppression impossible.");
      return;
    }
    const nouvelles = photos.filter((p) => p.id !== photo.id);
    cache.current.set(albumActif!, nouvelles);
    setPhotos(nouvelles);
    setFavoris((prev) => {
      const s = new Set(prev);
      s.delete(photo.id);
      return s;
    });
    if (indexVisionneuse !== null) {
      const visibles = filtreFavoris
        ? nouvelles.filter((p) => favoris.has(p.id))
        : nouvelles;
      if (visibles.length === 0) setIndexVisionneuse(null);
      else if (indexVisionneuse >= visibles.length)
        setIndexVisionneuse(visibles.length - 1);
    }
  }

  async function telechargerAlbum() {
    const album = albums.find((a) => a.id === albumActif);
    if (!album) return;
    setZipEnCours(true);
    try {
      const res = await fetch(`/api/albums/${album.id}/zip`);
      if (!res.ok) throw new Error();
      const { photos: entrees } = await res.json();
      await telechargerZip(entrees, nomZipAlbum(album.name));
    } catch {
      setErreur("Téléchargement impossible. Réessayez.");
    } finally {
      setZipEnCours(false);
    }
  }

  const nombrePhotos = (a: AlbumUi) => a.photos?.[0]?.count ?? 0;
  const photosVisibles = filtreFavoris
    ? photos.filter((p) => favoris.has(p.id))
    : photos;

  return (
    <div>
      {/* Onglets albums + actions */}
      <nav
        aria-label="Albums"
        className="sticky top-0 z-10 -mx-4 overflow-x-auto border-b border-sable-fonce bg-ivoire/95 px-4 py-3 backdrop-blur"
      >
        <div className="flex items-center gap-2">
          {albums.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                setAlbumActif(a.id);
                setIndexVisionneuse(null);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${
                a.id === albumActif
                  ? "bg-brique font-medium text-ivoire"
                  : "bg-sable/70 text-brun hover:bg-sable"
              }`}
            >
              {a.name}
              <span className="ml-1 text-xs opacity-60">
                {nombrePhotos(a)}
              </span>
            </button>
          ))}
          <button
            onClick={() => setFiltreFavoris((f) => !f)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${
              filtreFavoris
                ? "bg-terracotta font-medium text-ivoire"
                : "bg-sable/70 text-brun hover:bg-sable"
            }`}
            aria-pressed={filtreFavoris}
          >
            ♥ Favoris
          </button>
        </div>
        {peutTelecharger && albumActif && (
          <button
            onClick={telechargerAlbum}
            disabled={zipEnCours}
            className="mt-2 text-sm text-dore-fonce underline-offset-2 hover:underline disabled:opacity-50"
          >
            {zipEnCours
              ? "Préparation du ZIP…"
              : "Télécharger cet album en ZIP"}
          </button>
        )}
      </nav>

      {/* États */}
      {chargement && (
        <p className="py-16 text-center text-brun/50">Chargement…</p>
      )}
      {erreur && (
        <div className="py-16 text-center">
          <p className="text-brique">{erreur}</p>
          <button
            onClick={() => albumActif && charger(albumActif, true)}
            className="mt-3 rounded-lg border border-sable-fonce px-4 py-2 text-sm text-brun hover:border-dore"
          >
            Réessayer
          </button>
        </div>
      )}
      {!chargement && !erreur && photosVisibles.length === 0 && albumActif && (
        <p className="py-16 text-center text-sm text-brun/50">
          {filtreFavoris
            ? "Aucun favori dans cet album pour le moment."
            : "Aucune photo dans cet album pour le moment."}
        </p>
      )}

      {/* Grille */}
      <div className="grid grid-cols-3 gap-1 pt-4 sm:grid-cols-4 md:grid-cols-5">
        {photosVisibles.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setIndexVisionneuse(i)}
            className="group relative aspect-square overflow-hidden bg-sable"
            aria-label={`Ouvrir ${p.file_name}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.thumb_url}
              alt={p.file_name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
            {favoris.has(p.id) && (
              <span className="absolute right-1 top-1 text-sm text-terracotta drop-shadow">
                ♥
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Visionneuse plein écran */}
      {indexVisionneuse !== null && photosVisibles[indexVisionneuse] && (
        <Visionneuse
          photos={photosVisibles}
          index={indexVisionneuse}
          role={role}
          peutTelecharger={peutTelecharger}
          intervalleDiaporama={intervalleDiaporama}
          estFavori={favoris.has(photosVisibles[indexVisionneuse].id)}
          onToggleFavori={() =>
            basculerFavori(photosVisibles[indexVisionneuse].id)
          }
          peutSupprimer={role === "admin"}
          onSupprimer={() =>
            supprimerPhoto(photosVisibles[indexVisionneuse])
          }
          onNaviguer={setIndexVisionneuse}
          onFermer={() => setIndexVisionneuse(null)}
        />
      )}
    </div>
  );
}
