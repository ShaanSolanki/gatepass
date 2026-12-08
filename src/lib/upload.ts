import { db } from "./db";

// Images are stored in Postgres (Upload table) and served by /files/[id].
// That keeps the app stateless, so it runs on Vercel or any host without a disk.
// For heavy traffic this would move to S3/Cloudinary; only this file would change.
const TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_BYTES = 3 * 1024 * 1024;

export class UploadError extends Error {}

// Check the real file signature, not just the browser-supplied type, so a renamed file is rejected.
function sniff(b: Buffer) {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.length > 6 && b.toString("ascii", 0, 4) === "GIF8") return "image/gif";
  return null;
}

export async function saveImage(file: File | null | undefined): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (!TYPES.has(file.type)) throw new UploadError("Images must be PNG, JPG, WEBP or GIF.");
  if (file.size > MAX_BYTES) throw new UploadError("Images must be 3 MB or smaller.");
  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniff(data);
  if (!mime) throw new UploadError("That file is not a valid image.");
  const row = await db.upload.create({ data: { mime, size: data.length, data }, select: { id: true } });
  return `/files/${row.id}`;
}
