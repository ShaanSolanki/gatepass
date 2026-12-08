import type { Prisma } from "@prisma/client";
import { db } from "./db";

// Shared by the participants table and the CSV export, so "export" always
// exports exactly what the organizer is looking at.

export type ParticipantFilter = { q?: string; ticket?: string; from?: string; to?: string };

export function participantWhere(eventId: string, f: ParticipantFilter): Prisma.RegistrationWhereInput {
  const where: Prisma.RegistrationWhereInput = { eventId };
  const q = f.q?.trim();
  if (q) {
    const digits = q.replace(/\D/g, "");
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { code: { contains: q.toUpperCase() } },
      ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
    ];
  }
  if (f.ticket) where.ticketId = f.ticket;
  // Dates are picked in IST; convert the day boundaries to UTC instants.
  const range: Prisma.DateTimeFilter = {};
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) range.gte = new Date(`${f.from}T00:00:00+05:30`);
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) range.lte = new Date(`${f.to}T23:59:59.999+05:30`);
  if (range.gte || range.lte) where.createdAt = range;
  return where;
}

export function findParticipants(eventId: string, f: ParticipantFilter, take?: number, skip?: number) {
  return db.registration.findMany({
    where: participantWhere(eventId, f),
    orderBy: { createdAt: "desc" },
    include: { ticket: { select: { name: true } } },
    take,
    skip,
  });
}
