import { notFound, redirect } from "next/navigation";
import { db } from "./db";
import { readSession } from "./session";

// Every dashboard page and server action goes through these helpers.
// Ownership is checked on the server: an org can only ever load its own events.

export async function currentOrg() {
  const s = await readSession();
  if (!s || s.role !== "org") return null;
  const org = await db.organization.findUnique({ where: { id: s.sub } });
  return org && org.isActive ? org : null;
}

export async function requireOrg() {
  const org = await currentOrg();
  if (!org) redirect("/login");
  return org;
}

/** Loads an event only if it belongs to the logged-in org. Anyone else gets a 404, not a 403,
 *  so ids of other organizations' events are not confirmed to exist. */
export async function requireOwnedEvent(eventId: string) {
  const org = await requireOrg();
  const event = await db.event.findFirst({ where: { id: eventId, orgId: org.id } });
  if (!event) notFound();
  return { org, event };
}

export async function requireAdmin() {
  const s = await readSession();
  if (!s || s.role !== "admin") redirect("/admin/login");
  return s;
}
