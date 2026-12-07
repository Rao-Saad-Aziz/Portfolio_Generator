import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
const folder = path.join(process.cwd(), "storage");
function s3() {
  return new S3Client({
    region: process.env.S3_REGION || "auto",
    ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT } : {}),
    // Supabase Storage requires path-style requests; R2 and S3 work with
    // either style, so this stays opt-in per provider.
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    },
  });
}
export async function putFile(key, buffer, mime) {
  const driver = process.env.STORAGE_DRIVER || "local";
  if (process.env.NODE_ENV === "production" && driver !== "s3")
    throw new Error("Production requires S3-compatible storage.");
  if (driver === "s3") {
    await s3().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mime,
      }),
    );
  } else {
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, key), buffer);
  }
  return driver;
}
export async function getFile(row) {
  if (row.storage === "s3") {
    const r = await s3().send(
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: row.key }),
    );
    return Buffer.from(await r.Body.transformToByteArray());
  }
  return readFile(path.join(folder, row.key));
}
export async function removeFile(row) {
  if (row.storage === "s3")
    await s3().send(
      new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: row.key }),
    );
  else
    await unlink(path.join(folder, row.key)).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
}
