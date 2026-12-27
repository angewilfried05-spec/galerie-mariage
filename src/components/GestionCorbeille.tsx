"use client";

import { useState } from "react";

export interface PhotoCorbeille {
  id: string;
  file_name: string;
  album: string;
  jours_restants: number;
  thumb_url: string;
}

export default function GestionCorbeille({
  photos: photosInitiales,
}: {
  photos: PhotoCorbeille[];
}) {
  const [photos, setPhotos] = useState(photosInitiales);
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function basculer(id: string) {
    setSelection((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
  }

  async function agir(action: "restaurer" | "supprimer", ids: string[]) {
    if (ids.length === 0) return;
    if (
      action === "supprimer" &&
      !window.confirm(
        `Supprimer définitivement ${ids.length} photo(s) ? Action irréversible.`,
      )
    ) {
      return;
    }
    setChargement(true);
    setErreur(null);
    const res = await fetch("/api/admin/corbeille", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, photoIds: ids }),
    });
    setChargement(false);
    if (res.ok) {
      const fait = new Set(ids);
      setPhotos((prev) => prev.filter((p) => !fait.has(p.id)));
      setSelection((prev) => {
        const s = new Set(prev);
        ids.forEach((id) => s.delete(id));
        return s;
      });
    } else {
      setErreur("Action impossible. Réessayez.");
    }
  }

  if (photos.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-sable-fonce p-10 text-center text-sm text-brun/50">
        La corbeille est vide.
      </p>
    );
  }

  const ids = [...selection];

  return (
    <div className="space-y-4">
      {/* Actions globales */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() =>
            setSelection(
              selection.size === photos.length
                ? new Set()
                : new Set(photos.map((p) => p.id)),
            )
          }
          className="rounded-lg border border-sable-fonce px-3 py-1.5 text-sm text-brun/70 hover:border-dore"
        >
          {selection.size === photos.length
            ? "Tout désélectionner"
            : "Tout sélectionner"}
        </button>
        <button
          onClick={() => agir("restaurer", ids)}
          disabled={chargement || ids.length === 0}
          className="rounded-lg bg-dore-fonce px-3 py-1.5 text-sm font-medium text-ivoire hover:bg-dore disabled:opacity-50"
        >
          Restaurer ({ids.length})
        </button>
        <button
          onClick={() => agir("supprimer", ids)}
          disabled={chargement || ids.length === 0}
          className="rounded-lg bg-brique px-3 py-1.5 text-sm font-medium text-ivoire hover:bg-terracotta disabled:opacity-50"
        >
          Supprimer définitivement ({ids.length})
        </button>
      </div>

      {erreur && <p className="text-sm text-brique">{erreur}</p>}

      {/* Grille des photos */}
      <ul className="grid grid-cols-3 gap-1 sm:grid-cols-4">
        {photos.map((p) => (
          <li key={p.id} className="relative">
            <button
              onClick={() => basculer(p.id)}
              className={`group relative block aspect-square w-full overflow-hidden rounded-lg border-2 ${
                selection.has(p.id) ? "border-dore" : "border-transparent"
              }`}
              aria-pressed={selection.has(p.id)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.thumb_url}
                alt={p.file_name}
                loading="lazy"
                className="h-full w-full object-cover opacity-80"
              />
              <span
                className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                  selection.has(p.id)
                    ? "bg-dore text-nuit"
                    : "bg-nuit/50 text-ivoire/60"
                }`}
              >
                {selection.has(p.id) ? "✓" : "○"}
              </span>
              <span className="absolute inset-x-0 bottom-0 bg-nuit/60 px-1.5 py-1 text-left text-[10px] leading-tight text-ivoire">
                <span className="block truncate">{p.file_name}</span>
                <span className="block text-ivoire/60">
                  {p.album} · {p.jours_restants} j restant
                  {p.jours_restants > 1 ? "s" : ""}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
