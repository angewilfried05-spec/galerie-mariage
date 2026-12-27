import { NextRequest, NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import {
  hashAccessCode,
  isValidAccessCode,
  normalizeAccessCode,
} from "@/lib/invite";

/**
 * Réglages réservés aux mariés (admins).
 * Actions : set_guest_code, set_guest_download.
 */
export async function POST(request: NextRequest) {
  const session = await getSessionInfo();
  if (session.role !== "admin") {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const supabase = createServiceClient();

  switch (body?.action) {
    case "set_guest_code": {
      const code = normalizeAccessCode(
        typeof body.code === "string" ? body.code : "",
      );
      if (!isValidAccessCode(code)) {
        return NextResponse.json(
          { error: "format_invalide" },
          { status: 400 },
        );
      }
      await supabase
        .from("settings")
        .upsert({ key: "guest_code_hash", value: hashAccessCode(code) });
      return NextResponse.json({ ok: true });
    }

    case "set_guest_download": {
      await supabase
        .from("settings")
        .upsert({ key: "guest_can_download", value: body.enabled === true });
      return NextResponse.json({ ok: true });
    }

    default:
      return NextResponse.json(
        { error: "action_inconnue" },
        { status: 400 },
      );
  }
}
