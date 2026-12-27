/**
 * Sessions invités : JWT signé (HS256, jose) posé en cookie HttpOnly.
 * getSessionInfo() combine session Supabase (admin) et cookie invité.
 */

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Role } from "./authorization";
import { serverEnv } from "./env";
import { DUREE_SESSION_INVITE_MS } from "./invite";
import { createClient } from "./supabase/server";

export const GUEST_COOKIE = "gm_invite";
const ISSUER = "galerie-mariage";

function secretKey(): Uint8Array {
  return new TextEncoder().encode(serverEnv.sessionSecret());
}

export async function signGuestSession(sessionId: string): Promise<string> {
  return new SignJWT({ sid: sessionId, sub: "invite" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(
      new Date(Date.now() + DUREE_SESSION_INVITE_MS).getTime() / 1000,
    )
    .sign(secretKey());
}

/** Renvoie l'id de session invité si le token est valide, sinon null. */
export async function verifyGuestToken(
  token: string,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: ISSUER,
    });
    return typeof payload.sid === "string" ? payload.sid : null;
  } catch {
    return null;
  }
}

export const GUEST_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: DUREE_SESSION_INVITE_MS / 1000,
};

export interface SessionInfo {
  role: Role;
  /** id de la ligne guest_sessions, pour les invités. */
  guestSessionId?: string;
  /** id auth.users, pour les admins. */
  userId?: string;
}

/**
 * Rôle courant : admin (session Supabase + profil admin),
 * invité (cookie signé valide), sinon anonyme.
 * À utiliser dans les route handlers et server components.
 */
export async function getSessionInfo(): Promise<SessionInfo> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role === "admin") {
      return { role: "admin", userId: user.id };
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(GUEST_COOKIE)?.value;
  if (token) {
    const sid = await verifyGuestToken(token);
    if (sid) return { role: "invite", guestSessionId: sid };
  }

  return { role: "anonyme" };
}

/**
 * Identifiant « propriétaire » pour les favoris :
 * 'user:<uuid>' (marié) ou 'guest:<uuid>' (session invitée).
 */
export function ownerFromSession(session: SessionInfo): string | null {
  if (session.role === "admin" && session.userId) {
    return `user:${session.userId}`;
  }
  if (session.role === "invite" && session.guestSessionId) {
    return `guest:${session.guestSessionId}`;
  }
  return null;
}
