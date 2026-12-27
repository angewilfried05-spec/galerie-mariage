import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { signerUrlDepot } from "@/lib/r2";
import {
  buildObjectKeys,
  extensionFromMimeType,
  sanitizeFileName,
} from "@/lib/storage";
import { cleDedupe, raisonRefus } from "@/lib/upload";

interface FichierDemande {
  fileName: string;
  mimeType: string;
  bytes: number;
}

/**
 * Prépare un lot d'envois : pour chaque fichier, signe les 3 URLs PUT R2
 * (original, web, thumb) ou signale un doublon à ignorer.
 */
export async function POST(request: NextRequest) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const albumId = body?.albumId;
  const files: FichierDemande[] = Array.isArray(body?.files)
    ? body.files
    : [];
  if (typeof albumId !== "string" || files.length === 0) {
    return NextResponse.json({ error: "format_invalide" }, { status: 400 });
  }

  const supabase = createServiceClient();

  const { data: album } = await supabase
    .from("albums")
    .select("id")
    .eq("id", albumId)
    .is("deleted_at", null)
    .single();
  if (!album) {
    return NextResponse.json({ error: "album_inconnu" }, { status: 404 });
  }

  // Photos déjà présentes dans l'album (pour ignorer les doublons).
  const { data: existantes } = await supabase
    .from("photos")
    .select("file_name, bytes")
    .eq("album_id", albumId)
    .is("deleted_at", null);
  const dejaPresentes = new Set(
    (existantes ?? []).map((p) => cleDedupe(p.file_name, p.bytes ?? 0)),
  );

  const items = await Promise.all(
    files.map(async (f) => {
      const fileName = sanitizeFileName(String(f.fileName ?? ""));
      const mimeType = String(f.mimeType ?? "");
      const bytes = Number(f.bytes) || 0;
      const base = { fileName: String(f.fileName ?? "") };

      const refus = raisonRefus(mimeType);
      if (refus) return { ...base, statut: "refuse" as const, raison: refus };

      if (dejaPresentes.has(cleDedupe(fileName, bytes))) {
        return { ...base, statut: "ignore" as const };
      }

      const photoId = crypto.randomUUID();
      const keys = buildObjectKeys(
        albumId,
        photoId,
        extensionFromMimeType(mimeType),
      );
      const [original, web, thumb] = await Promise.all([
        signerUrlDepot(keys.originalKey, mimeType),
        signerUrlDepot(keys.webKey, "image/webp"),
        signerUrlDepot(keys.thumbKey, "image/webp"),
      ]);

      return {
        ...base,
        statut: "prepare" as const,
        photoId,
        putUrls: { original, web, thumb },
      };
    }),
  );

  return NextResponse.json({ items });
}
