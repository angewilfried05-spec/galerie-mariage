function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variable d'environnement manquante : ${name}`);
  }
  return value;
}

/** Variables publiques : sûres à utiliser côté navigateur. */
export const publicEnv = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
};

/** Variables secrètes : réservées au serveur (route handlers, server components). */
export const serverEnv = {
  supabaseServiceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY"),
  r2AccountId: () => required("R2_ACCOUNT_ID"),
  r2AccessKeyId: () => required("R2_ACCESS_KEY_ID"),
  r2SecretAccessKey: () => required("R2_SECRET_ACCESS_KEY"),
  r2BucketName: () => required("R2_BUCKET_NAME"),
  sessionSecret: () => required("SESSION_SECRET"),
};

export function r2Endpoint(): string {
  return `https://${serverEnv.r2AccountId()}.r2.cloudflarestorage.com`;
}
