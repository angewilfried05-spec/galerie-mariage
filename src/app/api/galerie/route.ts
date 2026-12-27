import { NextResponse } from "next/server";
import { getSessionInfo } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { canViewGallery } from "@/lib/authorization";

/** Liste des albums (+ nombre de photos) pour tout visiteur authentifié. */
export async function GET() {
  const session = await getSessionInfo();
  if (!canViewGallery(session.role)) {
    return NextResponse.json({ error: "non_autorise" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const [albums, reglages] = await Promise.all([
    supabase
      .from("albums")
      .select("id, name, position, photos(count)")
      .is("deleted_at", null)
      .is("photos.deleted_at", null)
      .order("position", { ascending: true }),
    supabase
      .from("settings")
      .select("key, value")
      .in("key", ["guest_can_download", "slideshow_interval_ms"]),
  ]);

  const valeur = (key: string) =>
    reglages.data?.find((s) => s.key === key)?.value;

  return NextResponse.json({
    role: session.role,
    guestCanDownload: valeur("guest_can_download") === true,
    slideshowIntervalMs:
      typeof valeur("slideshow_interval_ms") === "number"
        ? valeur("slideshow_interval_ms")
        : 5000,
    albums: albums.data ?? [],
  });
}
