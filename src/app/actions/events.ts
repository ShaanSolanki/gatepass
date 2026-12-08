"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOrg, requireOwnedEvent } from "@/lib/auth";
import { uniqueSlug, slugify } from "@/lib/slug";
import { saveImage, UploadError } from "@/lib/upload";
import { defaultPage, PageSchema } from "@/lib/page";
import { SYSTEM_FIELDS, FIELD_TYPES, HAS_OPTIONS } from "@/lib/fields";

export type ActionState = { error?: string; fieldErrors?: Record<string, string>; ok?: string; data?: unknown } | undefined;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time.");

const DetailsSchema = z
  .object({
    name: z.string().trim().min(3, "Give the event a name (3+ characters).").max(120),
    description: z.string().trim().max(5000).default(""),
    category: z.string().trim().min(2, "Pick or type a category.").max(40),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
    startTime: time,
    endTime: time,
    mode: z.enum(["OFFLINE", "ONLINE"]),
    venue: z.string().trim().max(300).default(""),
    onlineUrl: z.string().trim().max(500).default(""),
    organizerName: z.string().trim().min(2, "Who is organizing?").max(120),
    contactEmail: z.string().trim().email("Enter a valid contact email."),
    contactPhone: z.string().trim().max(30).default(""),
    videoUrl: z.string().trim().max(500).default(""),
  })
  .superRefine((v, ctx) => {
    if (v.endTime <= v.startTime) ctx.addIssue({ code: "custom", path: ["endTime"], message: "End time must be after the start time." });
    if (v.mode === "OFFLINE" && !v.venue) ctx.addIssue({ code: "custom", path: ["venue"], message: "Add the venue for an in-person event." });
    if (v.mode === "ONLINE" && v.onlineUrl && !/^https?:\/\//.test(v.onlineUrl)) ctx.addIssue({ code: "custom", path: ["onlineUrl"], message: "Use a full link starting with https://" });
    if (v.videoUrl && !/^https?:\/\//.test(v.videoUrl)) ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "Use a full link starting with https://" });
  });

function errorsOf(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

function readDetails(fd: FormData) {
  const keys = ["name", "description", "category", "date", "startTime", "endTime", "mode", "venue", "onlineUrl", "organizerName", "contactEmail", "contactPhone", "videoUrl"];
  return DetailsSchema.safeParse(Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "")])));
}

async function readImages(fd: FormData) {
  const banner = await saveImage(fd.get("banner") as File | null);
  const logo = await saveImage(fd.get("logo") as File | null);
  return { banner, logo };
}

export async function createEvent(_: ActionState, fd: FormData): Promise<ActionState> {
  const org = await requireOrg();
  const parsed = readDetails(fd);
  if (!parsed.success) return { fieldErrors: errorsOf(parsed.error), error: "Some details need fixing." };
  let imgs;
  try {
    imgs = await readImages(fd);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  const d = parsed.data;
  const event = await db.event.create({
    data: {
      orgId: org.id,
      // "TechFest" on 2027-02-14 -> techfest-2027; a name that already has the year keeps it once.
      slug: await uniqueSlug(d.name.includes(d.date.slice(0, 4)) ? d.name : `${d.name} ${d.date.slice(0, 4)}`),
      ...d,
      date: new Date(`${d.date}T00:00:00.000Z`),
      onlineUrl: d.onlineUrl || null,
      videoUrl: d.videoUrl || null,
      bannerUrl: imgs.banner,
      logoUrl: imgs.logo ?? org.logoUrl,
      page: defaultPage(d),
      fields: { create: SYSTEM_FIELDS.map((f, i) => ({ ...f, options: [], position: i })) },
      tickets: { create: [{ name: "General", description: "", quantity: 100, position: 0 }] },
    },
  });
  redirect(`/dashboard/events/${event.id}?created=1`);
}

export async function updateEvent(eventId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const { event } = await requireOwnedEvent(eventId);
  const parsed = readDetails(fd);
  if (!parsed.success) return { fieldErrors: errorsOf(parsed.error), error: "Some details need fixing." };
  let imgs;
  try {
    imgs = await readImages(fd);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  const d = parsed.data;
  const wantSlug = slugify(String(fd.get("slug") ?? "") || event.slug);
  const slug = wantSlug === event.slug ? event.slug : await uniqueSlug(wantSlug, event.id);
  await db.event.update({
    where: { id: event.id },
    data: {
      ...d,
      slug,
      date: new Date(`${d.date}T00:00:00.000Z`),
      onlineUrl: d.onlineUrl || null,
      videoUrl: d.videoUrl || null,
      ...(imgs.banner ? { bannerUrl: imgs.banner } : {}),
      ...(imgs.logo ? { logoUrl: imgs.logo } : {}),
      ...(fd.get("removeBanner") ? { bannerUrl: null } : {}),
    },
  });
  revalidatePath(`/dashboard/events/${event.id}`);
  return { ok: slug !== wantSlug ? `Saved. That link was taken, so the event lives at /event/${slug}.` : "Saved." };
}

const STATUS_MOVES: Record<string, string[]> = {
  DRAFT: ["PUBLISHED", "CANCELLED"],
  PUBLISHED: ["DRAFT", "CLOSED", "CANCELLED"],
  CLOSED: ["PUBLISHED", "CANCELLED"],
  CANCELLED: ["DRAFT"],
};

export async function setStatus(eventId: string, status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED") {
  const { event } = await requireOwnedEvent(eventId);
  if (!STATUS_MOVES[event.status]?.includes(status)) return;
  if (status === "PUBLISHED") {
    const tickets = await db.ticketCategory.count({ where: { eventId } });
    if (tickets === 0) return;
  }
  await db.event.update({ where: { id: event.id }, data: { status } });
  revalidatePath(`/dashboard/events/${event.id}`);
  revalidatePath(`/event/${event.slug}`);
}

export async function deleteEvent(eventId: string, fd: FormData) {
  const { event } = await requireOwnedEvent(eventId);
  // Typed confirmation: the organizer must type the event's slug.
  if (String(fd.get("confirm") ?? "").trim() !== event.slug) redirect(`/dashboard/events/${event.id}?deleteError=1#danger`);
  await db.event.delete({ where: { id: event.id } });
  redirect("/dashboard?deleted=1");
}

// ---------- landing page ----------

export async function savePage(eventId: string, json: string): Promise<ActionState> {
  const { event } = await requireOwnedEvent(eventId);
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { error: "Could not read the page. Reload and try again." };
  }
  const parsed = PageSchema.safeParse(data);
  if (!parsed.success) return { error: "Some section has invalid content: " + parsed.error.issues[0]?.message };
  await db.event.update({ where: { id: event.id }, data: { page: parsed.data } });
  revalidatePath(`/event/${event.slug}`);
  return { ok: "Page saved." };
}

/** Image upload used by the page builder (section images, speaker photos, sponsor logos). */
export async function uploadPageImage(eventId: string, fd: FormData): Promise<{ url?: string; error?: string }> {
  await requireOwnedEvent(eventId);
  try {
    const url = await saveImage(fd.get("file") as File | null);
    return url ? { url } : { error: "Choose an image first." };
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
}

// ---------- registration form ----------

const FieldInput = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, "Every field needs a label.").max(120),
  type: z.enum(FIELD_TYPES),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(100)).max(40),
  minLength: z.number().int().min(0).max(5000).nullable(),
  maxLength: z.number().int().min(1).max(5000).nullable(),
  minValue: z.number().nullable(),
  maxValue: z.number().nullable(),
  systemKey: z.string().nullable(),
});

export async function saveForm(eventId: string, json: string): Promise<ActionState> {
  const { event } = await requireOwnedEvent(eventId);
  let parsed;
  try {
    parsed = z.array(FieldInput).max(40).safeParse(JSON.parse(json));
  } catch {
    return { error: "Could not read the form. Reload and try again." };
  }
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid form." };
  const fields = parsed.data;

  for (const f of fields) {
    if (HAS_OPTIONS.has(f.type) && f.options.length < 2) return { error: `"${f.label}" needs at least two options.` };
    if (f.minLength != null && f.maxLength != null && f.minLength > f.maxLength) return { error: `"${f.label}": minimum length is above the maximum.` };
    if (f.minValue != null && f.maxValue != null && f.minValue > f.maxValue) return { error: `"${f.label}": minimum is above the maximum.` };
  }
  // The built-in name and email fields must survive, with their types, so search and the confirmation email keep working.
  const existing = await db.formField.findMany({ where: { eventId: event.id } });
  for (const sys of existing.filter((f) => f.systemKey)) {
    const kept = fields.find((f) => f.id === sys.id);
    if (!kept) return { error: `"${sys.label}" is built in and cannot be removed.` };
    kept.type = sys.type;
    kept.systemKey = sys.systemKey;
    if (sys.systemKey !== "phone") kept.required = true;
  }

  const keepIds = new Set(fields.map((f) => f.id).filter(Boolean) as string[]);
  const ownIds = new Set(existing.map((f) => f.id));
  await db.$transaction([
    db.formField.deleteMany({ where: { eventId: event.id, id: { notIn: [...keepIds] } } }),
    ...fields.map((f, position) => {
      const data = {
        label: f.label, type: f.type, required: f.required, position,
        options: HAS_OPTIONS.has(f.type) ? f.options : [],
        minLength: f.minLength, maxLength: f.maxLength, minValue: f.minValue, maxValue: f.maxValue,
      };
      return f.id && ownIds.has(f.id)
        ? db.formField.update({ where: { id: f.id }, data })
        : db.formField.create({ data: { ...data, eventId: event.id, systemKey: null } });
    }),
  ]);
  revalidatePath(`/event/${event.slug}`);
  const saved = await db.formField.findMany({ where: { eventId: event.id }, orderBy: { position: "asc" } });
  return { ok: "Form saved.", data: saved };
}

// ---------- tickets & capacity ----------

const TicketsInput = z.object({
  maxCapacity: z.number().int().min(1).max(1_000_000).nullable(),
  regOpensAt: z.string().nullable(),
  regClosesAt: z.string().nullable(),
  tickets: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1, "Every ticket needs a name.").max(60),
        description: z.string().trim().max(200).default(""),
        quantity: z.number().int().min(1, "Quantity must be at least 1.").max(1_000_000),
      }),
    )
    .min(1, "Keep at least one ticket category.")
    .max(12),
});

export async function saveTickets(eventId: string, json: string): Promise<ActionState> {
  const { event } = await requireOwnedEvent(eventId);
  let parsed;
  try {
    parsed = TicketsInput.safeParse(JSON.parse(json));
  } catch {
    return { error: "Could not read the tickets. Reload and try again." };
  }
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid tickets." };
  const { tickets, maxCapacity } = parsed.data;
  const opens = parsed.data.regOpensAt ? new Date(parsed.data.regOpensAt) : null;
  const closes = parsed.data.regClosesAt ? new Date(parsed.data.regClosesAt) : null;
  if ((opens && isNaN(+opens)) || (closes && isNaN(+closes))) return { error: "Registration dates are not valid." };
  if (opens && closes && closes <= opens) return { error: "Registrations must close after they open." };

  const existing = await db.ticketCategory.findMany({
    where: { eventId: event.id },
    include: { _count: { select: { registrations: true } } },
  });
  const byId = new Map(existing.map((t) => [t.id, t]));
  for (const t of tickets) {
    const old = t.id ? byId.get(t.id) : undefined;
    if (old && t.quantity < old._count.registrations)
      return { error: `"${t.name}" already has ${old._count.registrations} registrations, so its quantity cannot go below that.` };
  }
  const keep = new Set(tickets.map((t) => t.id).filter(Boolean));
  const removed = existing.filter((t) => !keep.has(t.id));
  const blocked = removed.find((t) => t._count.registrations > 0);
  if (blocked) return { error: `"${blocked.name}" has registrations, so it cannot be deleted. Lower its quantity instead.` };
  const total = existing.reduce((n, t) => n + t._count.registrations, 0);
  if (maxCapacity != null && maxCapacity < total) return { error: `The event already has ${total} registrations; the limit cannot be lower.` };

  await db.$transaction([
    db.ticketCategory.deleteMany({ where: { id: { in: removed.map((t) => t.id) } } }),
    ...tickets.map((t, position) =>
      t.id && byId.has(t.id)
        ? db.ticketCategory.update({ where: { id: t.id }, data: { name: t.name, description: t.description, quantity: t.quantity, position } })
        : db.ticketCategory.create({ data: { eventId: event.id, name: t.name, description: t.description, quantity: t.quantity, position } }),
    ),
    db.event.update({ where: { id: event.id }, data: { maxCapacity, regOpensAt: opens, regClosesAt: closes } }),
  ]);
  revalidatePath(`/event/${event.slug}`);
  const saved = await db.ticketCategory.findMany({
    where: { eventId: event.id },
    orderBy: { position: "asc" },
    include: { _count: { select: { registrations: true } } },
  });
  return {
    ok: "Tickets saved.",
    data: saved.map((t) => ({ id: t.id, name: t.name, description: t.description, quantity: t.quantity, taken: t._count.registrations })),
  };
}
