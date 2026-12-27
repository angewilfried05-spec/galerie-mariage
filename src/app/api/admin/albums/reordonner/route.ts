import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { buildReorderUpdates } from "@/lib/albums";

/** Réordonnancement complet : le client envoie la liste ordonnée des ids. */
export async function POST(request: NextRequest) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const orderedIds: unknown = body?.orderedIds;
  if (
    !Array.isArray(orderedIds) ||
    orderedIds.some((id) => typeof id !== "string")
  ) {
    return NextResponse.json({ error: "format_invalide" }, { status: 400 });
  }

  const supabase = createServiceClient();

  // Ne met à jour que des albums existants.
  const { data: existants } = await supabase
    .from("albums")
    .select("id")
    .is("deleted_at", null);
  const idsValides = new Set((existants ?? []).map((a) => a.id));
  const updates = buildReorderUpdates(
    (orderedIds as string[]).filter((id) => idsValides.has(id)),
  );

  for (const { id, position } of updates) {
    const { error } = await supabase
      .from("albums")
      .update({ position })
      .eq("id", id);
    if (error) {
      return NextResponse.json(
        { error: "erreur_interne" },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ ok: true });
}
