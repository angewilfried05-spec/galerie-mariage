"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { estBalayage, indexSuivant } from "@/lib/galerie";
import { telechargerFichier } from "@/lib/telecharger";
import type { Role } from "@/lib/authorization";

export interface PhotoGalerie {
  id: string;
  file_name: string;
  width: number | null;
  height: number | null;
  thumb_url: string;
  web_url: string;
}

interface Props {
  photos: PhotoGalerie[];
  index: number;
  role: Role;
  peutTelecharger: boolean;
  intervalleDiaporama: number;
  estFavori: boolean;
  onToggleFavori: () => void;
  peutSupprimer?: boolean;
  onSupprimer?: () => void;
  onNaviguer: (index: number) => void;
  onFermer: () => void;
}

export default function Visionneuse({
  photos,
  index,
  role,
  peutTelecharger,
  intervalleDiaporama,
  estFavori,
  onToggleFavori,
  peutSupprimer,
  onSupprimer,
  onNaviguer,
  onFermer,
}: Props) {
  const [diaporama, setDiaporama] = useState(false);
  const [telechargement, setTelechargement] = useState(false);
  const tactile = useRef<{ x: number; y: number } | null>(null);

  const photo = photos[index];
  const total = photos.length;

  const naviguer = useCallback(
    (delta: number) => onNaviguer(indexSuivant(index, delta, total)),
    [index, total, onNaviguer],
  );

  // Clavier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
      if (e.key === "ArrowLeft") naviguer(-1);
      if (e.key === "ArrowRight") naviguer(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [naviguer, onFermer]);

  // Diaporama
  useEffect(() => {
    if (!diaporama) return;
    const t = setInterval(() => naviguer(1), intervalleDiaporama);
    return () => clearInterval(t);
  }, [diaporama, intervalleDiaporama, naviguer]);

  // Verrouille le défilement de la page derrière la visionneuse
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  async function telecharger() {
    setTelechargement(true);
    try {
      let url = photo.web_url;
      let nom = photo.file_name;
      if (role === "admin") {
        // Les mariés récupèrent l'original (URL signée à la demande)
        const res = await fetch("/api/photos/urls", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoIds: [photo.id], variant: "original" }),
        });
        const data = await res.json();
        url = data.urls?.[photo.id] ?? photo.web_url;
      } else {
        nom = nom.replace(/\.[a-z0-9]+$/i, "") + ".webp";
      }
      await telechargerFichier(url, nom);
    } catch {
      // échec silencieux : l'utilisateur peut réessayer
    } finally {
      setTelechargement(false);
    }
  }

  if (!photo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-nuit/95"
      onTouchStart={(e) => {
        const t = e.touches[0];
        tactile.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        if (!tactile.current) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - tactile.current.x;
        const dy = t.clientY - tactile.current.y;
        if (estBalayage(dx, dy)) naviguer(dx > 0 ? -1 : 1);
        tactile.current = null;
      }}
    >
      {/* Barre du haut */}
      <div className="flex items-center justify-between px-4 py-3 text-ivoire/90">
        <span className="text-sm">
          {index + 1} / {total}
        </span>
        <div className="flex items-center gap-4">
          <button
            onClick={onToggleFavori}
            className={`text-xl ${estFavori ? "text-terracotta" : "text-ivoire/60"} hover:text-terracotta`}
            aria-label={estFavori ? "Retirer des favoris" : "Ajouter aux favoris"}
            aria-pressed={estFavori}
          >
            {estFavori ? "♥" : "♡"}
          </button>
          {peutSupprimer && onSupprimer && (
            <button
              onClick={onSupprimer}
              className="text-sm text-ivoire/80 hover:text-terracotta"
              aria-label="Mettre à la corbeille"
            >
              Corbeille
            </button>
          )}
          {peutTelecharger && (
            <button
              onClick={telecharger}
              disabled={telechargement}
              className="text-ivoire/80 hover:text-dore-clair"
              aria-label="Télécharger"
            >
              {telechargement ? "…" : "⬇"}
            </button>
          )}
          <button
            onClick={() => setDiaporama((d) => !d)}
            className={`text-sm ${diaporama ? "text-dore-clair" : "text-ivoire/80"} hover:text-dore-clair`}
            aria-label="Diaporama"
          >
            {diaporama ? "⏸ Pause" : "▶ Diaporama"}
          </button>
          <button
            onClick={onFermer}
            className="text-xl text-ivoire/80 hover:text-dore-clair"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Image */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.id}
          src={photo.web_url}
          alt={photo.file_name}
          className="max-h-full max-w-full object-contain"
        />

        {/* Flèches (visibles au pointeur, utiles aussi au tactile) */}
        <button
          onClick={() => naviguer(-1)}
          aria-label="Photo précédente"
          className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-nuit/50 p-3 text-2xl text-ivoire/80 hover:text-dore-clair"
        >
          ‹
        </button>
        <button
          onClick={() => naviguer(1)}
          aria-label="Photo suivante"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-nuit/50 p-3 text-2xl text-ivoire/80 hover:text-dore-clair"
        >
          ›
        </button>
      </div>

      <p className="truncate px-4 pb-4 text-center text-xs text-ivoire/50">
        {photo.file_name}
      </p>
    </div>
  );
}
