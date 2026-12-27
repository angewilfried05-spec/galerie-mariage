/**
 * Accès Cloudflare R2 via l'API compatible S3.
 * Le serveur signe les URLs ; le navigateur téléverse/télécharge
 * directement vers R2 (aucun transit par Vercel).
 */

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2Endpoint, serverEnv } from "./env";

export const EXPIRATION_PUT_S = 15 * 60; // 15 minutes
export const EXPIRATION_GET_S = 60 * 60; // 1 heure

let client: S3Client | null = null;

function r2(): S3Client {
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: r2Endpoint(),
      credentials: {
        accessKeyId: serverEnv.r2AccessKeyId(),
        secretAccessKey: serverEnv.r2SecretAccessKey(),
      },
    });
  }
  return client;
}

/** URL signée pour téléverser un objet (PUT). */
export function signerUrlDepot(
  key: string,
  contentType: string,
): Promise<string> {
  return getSignedUrl(
    r2(),
    new PutObjectCommand({
      Bucket: serverEnv.r2BucketName(),
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: EXPIRATION_PUT_S },
  );
}

/** URL signée pour lire un objet (GET) — courte durée. */
export function signerUrlLecture(
  key: string,
  expiresIn: number = EXPIRATION_GET_S,
): Promise<string> {
  return getSignedUrl(
    r2(),
    new GetObjectCommand({
      Bucket: serverEnv.r2BucketName(),
      Key: key,
    }),
    { expiresIn },
  );
}

/**
 * Suppression définitive d'objets R2 (corbeille purgée).
 * DeleteObjects accepte au plus 1000 clés par appel — on découpe.
 * Les suppressions sont gratuites sur R2.
 */
export async function supprimerObjets(keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += 1000) {
    const lot = keys.slice(i, i + 1000);
    await r2().send(
      new DeleteObjectsCommand({
        Bucket: serverEnv.r2BucketName(),
        Delete: { Objects: lot.map((Key) => ({ Key })) },
      }),
    );
  }
}
