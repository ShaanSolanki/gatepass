import { db } from "./db";

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "event";
}

/** "techfest-2027", then "techfest-2027-2", "-3"... until free. */
export async function uniqueSlug(name: string, exceptEventId?: string) {
  const base = slugify(name);
  for (let i = 1; i < 500; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const taken = await db.event.findUnique({ where: { slug }, select: { id: true } });
    if (!taken || taken.id === exceptEventId) return slug;
  }
  throw new Error("Could not find a free slug");
}
