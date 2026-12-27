import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo, ownerFromSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";

/** Favoris de la session courante (marié ou invité). */
export async function GET() {
  const session = await getSessionInfo();
  const owner = ownerFromSession(session);
  if (!owner) {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("favorites")
    .select("photo_id")
    .eq("owner", owner);

  return NextResponse.json({
    photoIds: (data ?? []).map((f) => f.photo_id),
  });
}

/** Bascule un favori : ajoute s'il est absent, retire sinon. */
export async function POST(request: NextRequest) {
  const session = await getSessionInfo();
  const owner = ownerFromSession(session);
  if (!owner) {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const photoId = body?.photoId;
  if (typeof photoId !== "string") {
    return NextResponse.json({ error: "format_invalide" }, { status: 400 });
  }

  const supabase = createServiceClient();

  // La photo doit exister et être active.
  const { data: photo } = await supabase
    .from("photos")
    .select("id")
    .eq("id", photoId)
    .is("deleted_at", null)
    .single();
  if (!photo) {
    return NextResponse.json({ error: "photo_inconnue" }, { status: 404 });
  }

  const { data: existant } = await supabase
    .from("favorites")
    .select("id")
    .eq("photo_id", photoId)
    .eq("owner", owner)
    .maybeSingle();

  if (existant) {
    await supabase.from("favorites").delete().eq("id", existant.id);
    return NextResponse.json({ favori: false });
  }

  const { error } = await supabase
    .from("favorites")
    .insert({ photo_id: photoId, owner });
  if (error) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }
  return NextResponse.json({ favori: true });
}
