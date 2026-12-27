import { NextResponse } from "next/server";

/**
 * Vérification du code d'accès invité.
 * Implémentée à l'étape 2 (hash du code, limitation des tentatives,
 * cookie de session signé).
 */
export async function POST() {
  return NextResponse.json(
    { error: "service_non_configure" },
    { status: 503 },
  );
}
