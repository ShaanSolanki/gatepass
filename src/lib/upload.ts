import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";

// Images are stored on local disk under /public/uploads and served as static files.
// Fine for this assignment; in production this would be S3/Cloudinary (see README).
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
const MAX_BYTES = 3 * 1024 * 1024;

export class UploadError extends Error {}

export async function saveImage(file: File | null | undefined): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext) throw new UploadError("Images must be PNG, JPG, WEBP or GIF.");
  if (file.size > MAX_BYTES) throw new UploadError("Images must be 3 MB or smaller.");
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}
