import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";

/** Mettre une photo à la corbeille (restaurable 30 jours). */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("photos")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null);

  if (error) {
    return NextResponse.json({ error: "erreur_interne" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
