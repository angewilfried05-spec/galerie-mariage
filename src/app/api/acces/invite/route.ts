import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import {
  blocageRestantSecondes,
  DUREE_SESSION_INVITE_MS,
  estBloque,
  FENETRE_BLOCAGE_MS,
  isValidAccessCode,
  normalizeAccessCode,
  verifyAccessCode,
} from "@/lib/invite";
import {
  GUEST_COOKIE,
  GUEST_COOKIE_OPTIONS,
  signGuestSession,
} from "@/lib/session";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code : "";

  const identifier =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "inconnu";

  const supabase = createServiceClient();

  // ── Limitation des tentatives (anti force brute) ──────────────────
  const seuil = new Date(Date.now() - FENETRE_BLOCAGE_MS).toISOString();
  const { data: tentatives } = await supabase
    .from("access_attempts")
    .select("attempted_at")
    .eq("identifier", identifier)
    .eq("success", false)
    .gt("attempted_at", seuil);

  const timestamps = (tentatives ?? []).map((t) =>
    new Date(t.attempted_at).getTime(),
  );

  if (estBloque(timestamps)) {
    return NextResponse.json(
      {
        error: "trop_de_tentatives",
        retry_after: blocageRestantSecondes(timestamps),
      },
      { status: 429 },
    );
  }

  // ── Code configuré ? ──────────────────────────────────────────────
  const { data: reglage } = await supabase
    .from("settings")
    .select("value")
    .eq("key", "guest_code_hash")
    .single();

  const hash = reglage?.value;
  if (typeof hash !== "string") {
    return NextResponse.json(
      { error: "service_non_configure" },
      { status: 503 },
    );
  }

  // ── Vérification du code ──────────────────────────────────────────
  const valide =
    isValidAccessCode(normalizeAccessCode(code)) &&
    verifyAccessCode(code, hash);

  if (!valide) {
    await supabase
      .from("access_attempts")
      .insert({ identifier, success: false });
    return NextResponse.json({ error: "code_invalide" }, { status: 401 });
  }

  // ── Session invité ────────────────────────────────────────────────
  const { data: session, error } = await supabase
    .from("guest_sessions")
    .insert({
      expires_at: new Date(
        Date.now() + DUREE_SESSION_INVITE_MS,
      ).toISOString(),
    })
    .select("id")
    .single();

  if (error || !session) {
    return NextResponse.json(
      { error: "erreur_interne" },
      { status: 500 },
    );
  }

  await supabase
    .from("access_attempts")
    .insert({ identifier, success: true });

  const token = await signGuestSession(session.id);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(GUEST_COOKIE, token, GUEST_COOKIE_OPTIONS);
  return response;
}
