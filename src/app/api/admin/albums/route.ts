import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import {
  isValidAlbumName,
  nextAlbumPosition,
  normalizeAlbumName,
} from "@/lib/albums";

/** Liste des albums avec le nombre de photos actives. */
export async function GET() {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("albums")
    .select("id, name, position, created_at, photos(count)")
    .is("deleted_at", null)
    .is("photos.deleted_at", null)
    .order("position", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }
  return NextResponse.json({ albums: data });
}

/** Création d'un album (position = fin de liste). */
export async function POST(request: NextRequest) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const name = normalizeAlbumName(
    typeof body?.name === "string" ? body.name : "",
  );
  if (!isValidAlbumName(name)) {
    return NextResponse.json({ error: "nom_invalide" }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { data: existants } = await supabase
    .from("albums")
    .select("position")
    .is("deleted_at", null);

  const { data: album, error } = await supabase
    .from("albums")
    .insert({
      name,
      position: nextAlbumPosition(
        (existants ?? []).map((a) => a.position),
      ),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }
  return NextResponse.json({ album }, { status: 201 });
}
