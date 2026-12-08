import type { Event, TicketCategory } from "@prisma/client";

// Decides whether the public can register right now, and how many seats are left.
// Used by the public page (to show the state) and by the registration action
// (inside the transaction, with fresh counts) so both always agree.

export type TicketWithCount = TicketCategory & { taken: number };

export type Availability =
  | { open: true; seatsLeft: number | null }
  | { open: false; reason: "draft" | "closed" | "cancelled" | "takendown" | "not_started" | "ended" | "full"; seatsLeft: number | null; opensAt?: Date };

export function seatsLeftFor(t: { quantity: number; taken: number }) {
  return Math.max(0, t.quantity - t.taken);
}

export function availability(event: Pick<Event, "status" | "takenDown" | "maxCapacity" | "regOpensAt" | "regClosesAt">, tickets: TicketWithCount[], now = new Date()): Availability {
  const totalTaken = tickets.reduce((n, t) => n + t.taken, 0);
  const ticketSeats = tickets.reduce((n, t) => n + seatsLeftFor(t), 0);
  const capLeft = event.maxCapacity != null ? Math.max(0, event.maxCapacity - totalTaken) : null;
  const seatsLeft = capLeft == null ? ticketSeats : Math.min(capLeft, ticketSeats);

  if (event.takenDown) return { open: false, reason: "takendown", seatsLeft };
  if (event.status === "DRAFT") return { open: false, reason: "draft", seatsLeft };
  if (event.status === "CANCELLED") return { open: false, reason: "cancelled", seatsLeft };
  if (event.status === "CLOSED") return { open: false, reason: "closed", seatsLeft };
  if (event.regOpensAt && now < event.regOpensAt) return { open: false, reason: "not_started", seatsLeft, opensAt: event.regOpensAt };
  if (event.regClosesAt && now > event.regClosesAt) return { open: false, reason: "ended", seatsLeft };
  if (tickets.length === 0 || seatsLeft <= 0) return { open: false, reason: "full", seatsLeft: 0 };
  return { open: true, seatsLeft };
}

export const CLOSED_COPY: Record<string, string> = {
  draft: "This event is not published yet.",
  closed: "Registrations are closed.",
  cancelled: "This event has been cancelled.",
  takendown: "This event is not available.",
  not_started: "Registrations have not opened yet.",
  ended: "Registrations have ended.",
  full: "All seats are taken.",
};
