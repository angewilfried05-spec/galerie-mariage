import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { signerUrlLecture } from "@/lib/r2";
import {
  canAccessVariant,
  type PhotoVariant,
} from "@/lib/authorization";
import { variantKey } from "@/lib/storage";

const VARIANTES: PhotoVariant[] = ["original", "web", "thumb"];

/**
 * Re-signage d'URLs à la demande (expiration 1 h).
 * L'original est refusé aux invités (matrice des droits).
 */
export async function POST(request: NextRequest) {
  const session = await getSessionInfo();
  const body = await request.json().catch(() => null);
  const photoIds: unknown = body?.photoIds;
  const variant: PhotoVariant = VARIANTES.includes(body?.variant)
    ? body.variant
    : "web";

  if (!canAccessVariant(session.role, variant)) {
    return NextResponse.json({ error: "non_autorise" }, { status: 403 });
  }

  if (
    !Array.isArray(photoIds) ||
    photoIds.length === 0 ||
    photoIds.length > 500 ||
    photoIds.some((id) => typeof id !== "string")
  ) {
    return NextResponse.json({ error: "format_invalide" }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { data: photos } = await supabase
    .from("photos")
    .select("id, original_key, web_key, thumb_key")
    .in("id", photoIds as string[])
    .is("deleted_at", null);

  const urls: Record<string, string> = {};
  for (const p of photos ?? []) {
    urls[p.id] = await signerUrlLecture(
      variantKey(
        {
          originalKey: p.original_key,
          webKey: p.web_key,
          thumbKey: p.thumb_key,
        },
        variant,
      ),
    );
  }

  return NextResponse.json({ urls });
}
