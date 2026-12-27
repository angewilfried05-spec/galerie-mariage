"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function BoutonDeconnexion() {
  const router = useRouter();

  async function deconnecter() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      onClick={deconnecter}
      className="rounded-lg border border-sable-fonce px-3 py-1.5 text-sm text-brun/70 transition hover:border-terracotta hover:text-terracotta"
    >
      Se déconnecter
    </button>
  );
}
