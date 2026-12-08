import { db } from "./db";
import { availability, CLOSED_COPY, seatsLeftFor } from "./availability";
import { readPage } from "./page";
import type { FieldDef } from "./fields";

/** Everything the public page (and the organizer preview) needs for one event. */
export async function loadEventForPage(where: { slug: string } | { id: string }) {
  const event = await db.event.findUnique({
    where,
    include: {
      org: { select: { isActive: true } },
      fields: { orderBy: { position: "asc" } },
      tickets: { orderBy: { position: "asc" }, include: { _count: { select: { registrations: true } } } },
    },
  });
  if (!event) return null;
  const withCount = event.tickets.map((t) => ({ ...t, taken: t._count.registrations }));
  const avail = availability(event, withCount);
  // When an event-wide cap is lower than the category seats, no category can show more seats than the cap allows.
  const capLeft = avail.seatsLeft ?? Infinity;
  return {
    event,
    page: readPage(event.page),
    fields: event.fields as FieldDef[],
    tickets: withCount.map((t) => ({ id: t.id, name: t.name, description: t.description, left: Math.min(seatsLeftFor(t), capLeft) })),
    avail,
    closedText: avail.open ? undefined : CLOSED_COPY[avail.reason] + (avail.reason === "not_started" && avail.opensAt
      ? ` They open ${new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(avail.opensAt)}.`
      : ""),
  };
}
