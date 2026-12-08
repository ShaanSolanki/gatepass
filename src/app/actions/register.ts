"use server";
import { randomInt } from "crypto";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { validateAnswers, type FieldDef, type RawAnswers } from "@/lib/fields";
import { availability, CLOSED_COPY } from "@/lib/availability";
import { sendMail } from "@/lib/mail";
import { fmtDate, fmtTime } from "@/lib/format";

export type RegisterState = { error?: string; errors?: Record<string, string>; values?: RawAnswers; ticketId?: string } | undefined;

// No 0/O/1/I/L, so codes are easy to read out at the door.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function makeCode(slug: string) {
  const prefix = slug.replace(/[^a-z0-9]/g, "").slice(0, 4).toUpperCase() || "EVT";
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `${prefix}-${s}`;
}

class Closed extends Error {}

export async function register(slug: string, _: RegisterState, fd: FormData): Promise<RegisterState> {
  const event = await db.event.findUnique({
    where: { slug },
    include: { fields: { orderBy: { position: "asc" } }, org: { select: { isActive: true } } },
  });
  if (!event || !event.org.isActive || event.takenDown || event.status !== "PUBLISHED") return { error: "This event is not taking registrations." };

  const fields = event.fields as FieldDef[];
  const raw: RawAnswers = {};
  for (const f of fields) raw[f.id] = f.type === "CHECKBOX" ? fd.getAll(f.id).map(String) : String(fd.get(f.id) ?? "");
  const ticketId = String(fd.get("ticketId") ?? "");

  const { ok, errors, answers } = validateAnswers(fields, raw);
  if (!ticketId) errors.ticketId = "Choose a ticket.";
  if (!ok || errors.ticketId) return { errors, values: raw, ticketId, error: "Some answers need fixing." };

  const pick = (key: string) => {
    const f = fields.find((x) => x.systemKey === key);
    const v = f ? raw[f.id] : "";
    return (Array.isArray(v) ? v[0] : v ?? "").trim();
  };
  const name = pick("name");
  const email = pick("email").toLowerCase();
  const phone = pick("phone").replace(/[^\d+]/g, "");

  let code = "";
  try {
    // The seat check and the insert happen in one transaction, with the event row and the
    // ticket row locked (SELECT ... FOR UPDATE). Two people clicking Register for the last
    // seat at the same moment are handled one after the other, so a category can never be
    // oversold. Lock order is always event -> ticket, so two registrations cannot deadlock.
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${event.id} FOR UPDATE`;
      const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "TicketCategory" WHERE id = ${ticketId} AND "eventId" = ${event.id} FOR UPDATE`;
      if (!locked.length) throw new Closed("That ticket is no longer available. Pick another one.");

      const fresh = await tx.event.findUniqueOrThrow({ where: { id: event.id } });
      const tickets = await tx.ticketCategory.findMany({ where: { eventId: event.id }, include: { _count: { select: { registrations: true } } } });
      const withCount = tickets.map((t) => ({ ...t, taken: t._count.registrations }));
      const a = availability(fresh, withCount);
      if (!a.open) throw new Closed(CLOSED_COPY[a.reason]);
      const t = withCount.find((x) => x.id === ticketId)!;
      if (t.taken >= t.quantity) throw new Closed(`"${t.name}" just sold out. Pick another ticket.`);

      for (let attempt = 0; attempt < 5; attempt++) {
        code = makeCode(event.slug);
        const clash = await tx.registration.findUnique({ where: { code }, select: { id: true } });
        if (!clash) break;
      }
      await tx.registration.create({
        data: { code, eventId: event.id, ticketId, name, email, phone, answers: answers as unknown as Prisma.InputJsonValue },
      });
    });
  } catch (e) {
    if (e instanceof Closed) return { error: e.message, values: raw, ticketId };
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return { error: "This email is already registered for this event. Check your inbox for the confirmation.", values: raw, ticketId };
    throw e;
  }

  // Email failure should not undo a successful registration; it is logged and the confirmation page still shows the ticket.
  const ticket = await db.ticketCategory.findUnique({ where: { id: ticketId }, select: { name: true } });
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const link = `${base}/event/${event.slug}/ticket/${code}`;
  const where = event.mode === "ONLINE" ? `Online${event.onlineUrl ? `: ${event.onlineUrl}` : ""}` : event.venue;
  const text = [
    `Hi ${name},`,
    ``,
    `You're registered for ${event.name}.`,
    ``,
    `Registration ID: ${code}`,
    `Ticket: ${ticket?.name ?? ""}`,
    `When: ${fmtDate(event.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${fmtTime(event.startTime)} to ${fmtTime(event.endTime)}`,
    `Where: ${where}`,
    ``,
    `Your ticket with QR code: ${link}`,
    ``,
    `Questions? Reply to ${event.contactEmail}.`,
    `- ${event.organizerName}`,
  ].join("\n");
  try {
    await sendMail(email, `You're in: ${event.name} (${code})`, text);
  } catch (err) {
    console.error("[mail] confirmation failed", code, err);
  }

  redirect(`/event/${event.slug}/ticket/${code}?new=1`);
}
