"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/authorization";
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

  const nombrePhotos = (a: AlbumUi) => a.photos?.[0]?.count ?? 0;

  return (
    <div>
      {/* Onglets albums */}
      <nav
        aria-label="Albums"
        className="sticky top-0 z-10 -mx-4 overflow-x-auto border-b border-sable-fonce bg-ivoire/95 px-4 py-3 backdrop-blur"
      >
        <div className="flex gap-2">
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
        </div>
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
      {!chargement && !erreur && photos.length === 0 && albumActif && (
        <p className="py-16 text-center text-sm text-brun/50">
          Aucune photo dans cet album pour le moment.
        </p>
      )}

      {/* Grille */}
      <div className="grid grid-cols-3 gap-1 pt-4 sm:grid-cols-4 md:grid-cols-5">
        {photos.map((p, i) => (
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
          </button>
        ))}
      </div>

      {/* Visionneuse plein écran */}
      {indexVisionneuse !== null && photos[indexVisionneuse] && (
        <Visionneuse
          photos={photos}
          index={indexVisionneuse}
          role={role}
          peutTelecharger={peutTelecharger}
          intervalleDiaporama={intervalleDiaporama}
          onNaviguer={setIndexVisionneuse}
          onFermer={() => setIndexVisionneuse(null)}
        />
      )}
    </div>
  );
}
