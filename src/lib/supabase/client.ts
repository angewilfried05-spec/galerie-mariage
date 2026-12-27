"use client";

import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";

/** Client Supabase côté navigateur (clé anon uniquement). */
export function createClient() {
  return createBrowserClient(
    publicEnv.supabaseUrl(),
    publicEnv.supabaseAnonKey(),
  );
}
