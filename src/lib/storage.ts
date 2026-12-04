import "server-only";

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Čuvanje fajlova (SPEC 9). Na Railway-u: Storage Bucket preko S3 API-ja.
 * Lokalno, bez S3 varijabli: folder `.uploads/` u projektu (samo za razvoj).
 *
 * Ključevi: `public/…` (logo, galerija, vozila) i `private/…` (slike upita, računi – Sprint 2+).
 * Bucket je privatan; javni fajlovi se služe kroz `/api/files/<ključ>` (presigned preusmerenje).
 */

const LOCAL_DIR = path.join(process.cwd(), ".uploads");

type S3Config = { client: S3Client; bucket: string };
let s3: S3Config | null | undefined;

function getS3(): S3Config | null {
  if (s3 !== undefined) return s3;
  const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env;
  if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
    if (
      process.env.NODE_ENV === "production" &&
      process.env.NEXT_PHASE !== "phase-production-build"
    ) {
      console.error("[storage] S3 varijable nisu postavljene – upload slika neće raditi.");
    }
    s3 = null;
    return s3;
  }
  s3 = {
    bucket: S3_BUCKET,
    client: new S3Client({
      endpoint: S3_ENDPOINT,
      region: process.env.S3_REGION || "auto",
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "1",
      credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
    }),
  };
  return s3;
}

/** Lokalni folder je dozvoljen u razvoju, ili izričito sa STORAGE_DRIVER=local (lokalni test produkcije). */
function localAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.STORAGE_DRIVER === "local";
}

export function isStorageConfigured(): boolean {
  return getS3() !== null || localAllowed();
}

/** Dozvoljen ključ: samo slova, brojevi, `-`, `_`, `.`, `/`, bez `..`. */
export function isSafeKey(key: string): boolean {
  return /^(public|private)\/[a-zA-Z0-9/_.-]+$/.test(key) && !key.includes("..");
}

function localPath(key: string): string {
  if (!isSafeKey(key)) throw new Error("Invalid storage key");
  return path.join(LOCAL_DIR, key);
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  const cfg = getS3();
  if (cfg) {
    await cfg.client.send(
      new PutObjectCommand({ Bucket: cfg.bucket, Key: key, Body: body, ContentType: contentType }),
    );
    return;
  }
  if (!localAllowed()) throw new Error("Storage is not configured");
  const file = localPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

export async function deleteObject(key: string): Promise<void> {
  const cfg = getS3();
  if (cfg) {
    await cfg.client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
    return;
  }
  await unlink(localPath(key)).catch(() => undefined);
}

/** Privremeni link za čitanje (S3) ili null kad se koristi lokalni folder. */
export async function signedReadUrl(key: string, expiresInSeconds = 3600): Promise<string | null> {
  const cfg = getS3();
  if (!cfg) return null;
  return getSignedUrl(cfg.client, new GetObjectCommand({ Bucket: cfg.bucket, Key: key }), {
    expiresIn: expiresInSeconds,
  });
}

export async function readLocalObject(key: string): Promise<Buffer | null> {
  try {
    return await readFile(localPath(key));
  } catch {
    return null;
  }
}

/** Čita fajl iz bucket-a (ili lokalnog foldera) – npr. logo firme za PDF. */
export async function readObject(key: string): Promise<Buffer | null> {
  if (!isSafeKey(key)) return null;
  const cfg = getS3();
  if (!cfg) return readLocalObject(key);
  try {
    const res = await cfg.client.send(new GetObjectCommand({ Bucket: cfg.bucket, Key: key }));
    if (!res.Body) return null;
    return Buffer.from(await res.Body.transformToByteArray());
  } catch {
    return null;
  }
}
