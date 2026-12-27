"use client";

import { useState } from "react";
import { ALBUMS_SUGGERES, moveItem } from "@/lib/albums";

export interface AlbumUi {
  id: string;
  name: string;
  position: number;
  photos: { count: number }[];
}

function nombrePhotos(a: AlbumUi): number {
  return a.photos?.[0]?.count ?? 0;
}

export default function GestionAlbums({
  albumsInitiaux,
}: {
  albumsInitiaux: AlbumUi[];
}) {
  const [albums, setAlbums] = useState(albumsInitiaux);
  const [nouveau, setNouveau] = useState("");
  const [editionId, setEditionId] = useState<string | null>(null);
  const [editionNom, setEditionNom] = useState("");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function rafraichir() {
    const res = await fetch("/api/admin/albums");
    if (res.ok) {
      const data = await res.json();
      setAlbums(data.albums);
    }
  }

  async function creer(name: string) {
    setErreur(null);
    setChargement(true);
    const res = await fetch("/api/admin/albums", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setChargement(false);
    if (res.ok) {
      setNouveau("");
      await rafraichir();
    } else {
      setErreur("Nom invalide ou erreur serveur.");
    }
  }

  async function renommer(id: string) {
    const res = await fetch(`/api/admin/albums/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editionNom }),
    });
    if (res.ok) {
      setEditionId(null);
      await rafraichir();
    } else {
      setErreur("Nom invalide.");
    }
  }

  async function supprimer(album: AlbumUi) {
    const n = nombrePhotos(album);
    const message =
      n > 0
        ? `Supprimer l'album « ${album.name} » ? Ses ${n} photo(s) partiront à la corbeille (restaurables 30 jours).`
        : `Supprimer l'album « ${album.name} » ?`;
    if (!window.confirm(message)) return;
    const res = await fetch(`/api/admin/albums/${album.id}`, {
      method: "DELETE",
    });
    if (res.ok) await rafraichir();
    else setErreur("Suppression impossible.");
  }

  async function deplacer(index: number, direction: -1 | 1) {
    const cible = index + direction;
    if (cible < 0 || cible >= albums.length) return;
    const reordonnes = moveItem(albums, index, cible);
    setAlbums(reordonnes); // optimiste
    const res = await fetch("/api/admin/albums/reordonner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordonnes.map((a) => a.id) }),
    });
    if (!res.ok) await rafraichir(); // retour à l'état serveur en cas d'échec
  }

  const suggestionsRestantes = ALBUMS_SUGGERES.filter(
    (s) => !albums.some((a) => a.name.toLowerCase() === s.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Création */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (nouveau.trim()) creer(nouveau);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={nouveau}
          onChange={(e) => setNouveau(e.target.value)}
          placeholder="Nom du nouvel album"
          className="flex-1 rounded-lg border border-sable-fonce bg-white/80 px-4 py-3 text-brun placeholder:text-brun/40 focus:border-dore focus:outline-none focus:ring-2 focus:ring-dore/30"
        />
        <button
          type="submit"
          disabled={chargement || !nouveau.trim()}
          className="rounded-lg bg-brique px-4 py-3 font-medium text-ivoire transition hover:bg-terracotta disabled:opacity-50"
        >
          Créer
        </button>
      </form>

      {/* Suggestions */}
      {suggestionsRestantes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestionsRestantes.map((s) => (
            <button
              key={s}
              onClick={() => creer(s)}
              disabled={chargement}
              className="rounded-full border border-dore/50 bg-sable/60 px-3 py-1.5 text-sm text-brun transition hover:border-dore hover:bg-sable disabled:opacity-50"
            >
              + {s}
            </button>
          ))}
        </div>
      )}

      {erreur && (
        <p className="text-sm text-brique" role="alert">
          {erreur}
        </p>
      )}

      {/* Liste */}
      {albums.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-sable-fonce p-6 text-center text-sm text-brun/60">
          Aucun album pour l&apos;instant. Touchez une suggestion ci-dessus
          pour commencer.
        </p>
      ) : (
        <ul className="space-y-2">
          {albums.map((album, i) => (
            <li
              key={album.id}
              className="flex items-center gap-2 rounded-xl border border-sable-fonce bg-white/60 p-3"
            >
              {/* Réordonnancement */}
              <div className="flex flex-col">
                <button
                  onClick={() => deplacer(i, -1)}
                  disabled={i === 0}
                  aria-label={`Monter ${album.name}`}
                  className="px-1 text-brun/50 hover:text-terracotta disabled:opacity-20"
                >
                  ▲
                </button>
                <button
                  onClick={() => deplacer(i, 1)}
                  disabled={i === albums.length - 1}
                  aria-label={`Descendre ${album.name}`}
                  className="px-1 text-brun/50 hover:text-terracotta disabled:opacity-20"
                >
                  ▼
                </button>
              </div>

              {/* Nom / édition */}
              <div className="min-w-0 flex-1">
                {editionId === album.id ? (
                  <div className="flex gap-2">
                    <input
                      autoFocus
                      value={editionNom}
                      onChange={(e) => setEditionNom(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") renommer(album.id);
                        if (e.key === "Escape") setEditionId(null);
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-dore bg-white px-3 py-1.5 text-brun focus:outline-none focus:ring-2 focus:ring-dore/30"
                    />
                    <button
                      onClick={() => renommer(album.id)}
                      className="rounded-lg bg-brique px-3 py-1.5 text-sm text-ivoire"
                    >
                      OK
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="truncate font-medium text-brun">
                      {album.name}
                    </p>
                    <p className="text-xs text-brun/50">
                      {nombrePhotos(album)} photo
                      {nombrePhotos(album) > 1 ? "s" : ""}
                    </p>
                  </>
                )}
              </div>

              {/* Actions */}
              {editionId !== album.id && (
                <>
                  <button
                    onClick={() => {
                      setEditionId(album.id);
                      setEditionNom(album.name);
                    }}
                    className="rounded-lg border border-sable-fonce px-3 py-1.5 text-sm text-brun/70 hover:border-dore hover:text-dore-fonce"
                  >
                    Renommer
                  </button>
                  <button
                    onClick={() => supprimer(album)}
                    className="rounded-lg border border-sable-fonce px-3 py-1.5 text-sm text-brique hover:border-brique"
                  >
                    Supprimer
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
