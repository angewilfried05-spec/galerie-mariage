"use client";

import { useCallback, useRef, useState } from "react";
import { genererDerives } from "@/lib/images-client";
import { cleDedupe, estEnviable } from "@/lib/upload";
import { sanitizeFileName } from "@/lib/storage";

type StatutFichier =
  | "attente"
  | "refuse"
  | "ignore"
  | "preparation"
  | "envoi"
  | "termine"
  | "erreur";

interface Entree {
  id: string;
  file: File;
  statut: StatutFichier;
  progression: number; // 0 → 1
  detail?: string;
}

interface AlbumOption {
  id: string;
  name: string;
}

const CONCURRENCE = 3;
// Répartition de la progression : original 80 %, web 15 %, thumb 5 %.
const POIDS = { original: 0.8, web: 0.15, thumb: 0.05 };

function putAvecProgression(
  url: string,
  blob: Blob,
  contentType: string,
  onProgress: (fraction: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`depot_${xhr.status}`));
    xhr.onerror = () => reject(new Error("reseau"));
    xhr.ontimeout = () => reject(new Error("delai_depasse"));
    xhr.timeout = 10 * 60 * 1000;
    xhr.send(blob);
  });
}

const ETIQUETTES: Record<StatutFichier, string> = {
  attente: "En attente",
  refuse: "Non envoyé",
  ignore: "Déjà présente",
  preparation: "Préparation…",
  envoi: "Envoi…",
  termine: "Envoyée ✔",
  erreur: "Échec",
};

export default function ZoneEnvoi({ albums }: { albums: AlbumOption[] }) {
  const [albumId, setAlbumId] = useState(albums[0]?.id ?? "");
  const [entrees, setEntrees] = useState<Entree[]>([]);
  const [enCours, setEnCours] = useState(false);
  const [survol, setSurvol] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const compteur = useRef(0);

  const maj = useCallback((id: string, patch: Partial<Entree>) => {
    setEntrees((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    );
  }, []);

  function ajouter(liste: FileList | File[]) {
    setMessage(null);
    const vus = new Set(
      entrees.map((e) => cleDedupe(e.file.name, e.file.size)),
    );
    const nouvelles: Entree[] = [];
    for (const file of Array.from(liste)) {
      if (vus.has(cleDedupe(file.name, file.size))) continue; // déjà en file
      nouvelles.push({
        id: `f${++compteur.current}`,
        file,
        statut: estEnviable(file.type)
          ? "attente"
          : "refuse",
        progression: estEnviable(file.type) ? 0 : 1,
        detail: estEnviable(file.type)
          ? undefined
          : file.type.startsWith("image/")
            ? "Format non convertible (HEIC ?) — passez par JPG"
            : "Pas une image acceptée",
      });
    }
    setEntrees((prev) => [...prev, ...nouvelles]);
  }

  async function envoyerUn(album: string, entree: Entree) {
    const { file } = entree;
    const progressionPour = (base: number, poids: number) => (f: number) =>
      maj(entree.id, { progression: base + poids * f });

    try {
      const derives = await genererDerives(file);
      maj(entree.id, { progression: 0.05 });

      const prep = await fetch("/api/admin/photos/preparer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          albumId: album,
          files: [
            {
              fileName: file.name,
              mimeType: file.type,
              bytes: file.size,
            },
          ],
        }),
      }).then((r) => r.json());

      const item = prep.items?.[0];
      if (!item || item.statut === "refuse") {
        maj(entree.id, {
          statut: "refuse",
          progression: 1,
          detail: "Refusé par le serveur",
        });
        return;
      }
      if (item.statut === "ignore") {
        maj(entree.id, { statut: "ignore", progression: 1 });
        return;
      }

      const { putUrls, photoId } = item;

      // original → web → thumb, avec progression pondérée
      await putAvecProgression(
        putUrls.original,
        file,
        file.type,
        progressionPour(0.05, POIDS.original),
      );
      await putAvecProgression(
        putUrls.web,
        derives.web,
        "image/webp",
        progressionPour(0.05 + POIDS.original, POIDS.web),
      );
      await putAvecProgression(
        putUrls.thumb,
        derives.thumb,
        "image/webp",
        progressionPour(0.95, POIDS.thumb),
      );

      const conf = await fetch("/api/admin/photos/confirmer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          albumId: album,
          photoId,
          fileName: sanitizeFileName(file.name),
          mimeType: file.type,
          bytes: file.size,
          width: derives.width,
          height: derives.height,
          takenAt: new Date(file.lastModified).toISOString(),
        }),
      });
      if (!conf.ok) throw new Error("confirmation");

      maj(entree.id, { statut: "termine", progression: 1 });
    } catch {
      maj(entree.id, { statut: "erreur", detail: "Connexion interrompue ?" });
    }
  }

  async function demarrer() {
    if (!albumId) {
      setMessage("Créez d'abord un album (page Albums).");
      return;
    }
    setEnCours(true);
    setMessage(null);

    const aTraiter = entrees.filter(
      (e) => e.statut === "attente" || e.statut === "erreur",
    );
    aTraiter.forEach((e) => maj(e.id, { statut: "envoi", progression: 0 }));

    // Petite pool : CONCURRENCE fichiers en parallèle.
    const file = [...aTraiter];
    const workers = Array.from(
      { length: Math.min(CONCURRENCE, file.length) },
      async () => {
        let entree = file.shift();
        while (entree) {
          await envoyerUn(albumId, entree);
          entree = file.shift();
        }
      },
    );
    await Promise.all(workers);
    setEnCours(false);
  }

  const total = entrees.length;
  const terminees = entrees.filter(
    (e) => e.statut === "termine" || e.statut === "ignore",
  ).length;
  const progressionGlobale =
    total === 0
      ? 0
      : entrees.reduce((s, e) => s + e.progression, 0) / total;
  const enErreur = entrees.filter((e) => e.statut === "erreur").length;

  return (
    <div className="space-y-5">
      {/* Choix de l'album */}
      <label className="block">
        <span className="text-sm font-medium text-brun">Album de destination</span>
        <select
          value={albumId}
          onChange={(e) => setAlbumId(e.target.value)}
          className="mt-1 w-full rounded-lg border border-sable-fonce bg-white/80 px-4 py-3 text-brun focus:border-dore focus:outline-none"
        >
          {albums.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
          {albums.length === 0 && <option value="">— aucun album —</option>}
        </select>
      </label>

      {/* Zone de dépôt */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setSurvol(true);
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSurvol(false);
          ajouter(e.dataTransfer.files);
        }}
        className={`w-full rounded-2xl border-2 border-dashed p-8 text-center transition ${
          survol
            ? "border-dore bg-sable/60"
            : "border-sable-fonce bg-white/50 hover:border-dore"
        }`}
      >
        <p className="text-lg font-medium text-brun">
          Glissez vos photos ici
        </p>
        <p className="mt-1 text-sm text-brun/60">
          ou touchez pour choisir des fichiers — des centaines à la fois
        </p>
        <p className="mt-2 text-xs text-brun/40">
          Les fichiers déjà envoyés sont ignorés automatiquement (reprise
          possible après une coupure : resélectionnez le même dossier).
        </p>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && ajouter(e.target.files)}
      />

      {message && (
        <p className="rounded-lg bg-sable px-4 py-2 text-sm text-brun" role="status">
          {message}
        </p>
      )}

      {/* Progression globale */}
      {total > 0 && (
        <div>
          <div className="flex items-center justify-between text-sm text-brun/70">
            <span>
              {terminees}/{total} envoyée{total > 1 ? "s" : ""}
              {enErreur > 0 ? ` — ${enErreur} en échec` : ""}
            </span>
            <span>{Math.round(progressionGlobale * 100)} %</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-sable">
            <div
              className="h-full rounded-full bg-dore transition-all"
              style={{ width: `${progressionGlobale * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Actions */}
      {entrees.some((e) => e.statut === "attente" || e.statut === "erreur") && (
        <button
          onClick={demarrer}
          disabled={enCours}
          className="w-full rounded-lg bg-brique px-4 py-3 font-medium text-ivoire transition hover:bg-terracotta disabled:opacity-50"
        >
          {enCours
            ? "Envoi en cours…"
            : enErreur > 0
              ? "Reprendre / réessayer"
              : "Lancer l'envoi"}
        </button>
      )}

      {/* File d'attente */}
      {total > 0 && (
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {entrees.map((e) => (
            <li
              key={e.id}
              className="flex items-center gap-3 rounded-lg bg-white/60 px-3 py-2 text-sm"
            >
              <span className="min-w-0 flex-1 truncate text-brun">
                {e.file.name}
              </span>
              {e.statut === "envoi" && (
                <span className="w-12 text-right text-xs text-brun/50">
                  {Math.round(e.progression * 100)} %
                </span>
              )}
              <span
                className={`shrink-0 text-xs ${
                  e.statut === "termine"
                    ? "font-medium text-dore-fonce"
                    : e.statut === "erreur" || e.statut === "refuse"
                      ? "text-brique"
                      : "text-brun/50"
                }`}
                title={e.detail}
              >
                {ETIQUETTES[e.statut]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
