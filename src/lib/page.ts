import { z } from "zod";

// The landing page is stored as one JSON document on the event (Event.page).
// It is an ordered list of typed sections plus a small theme. Keeping it as JSON
// means adding a new section type never needs a migration, and the whole page
// can be saved, previewed and published as one unit.

export const SECTION_TYPES = ["about", "schedule", "speakers", "sponsors", "venue", "gallery", "faqs", "contact"] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const SECTION_LABEL: Record<SectionType, string> = {
  about: "About the event",
  schedule: "Schedule",
  speakers: "Speakers / guests",
  sponsors: "Sponsors",
  venue: "Venue details",
  gallery: "Images",
  faqs: "FAQs",
  contact: "Contact",
};

const str = (max: number) => z.string().trim().max(max).default("");
// Links and image sources end up in href/src on the public page, so only allow
// http(s) links and our own uploaded files. This blocks "javascript:" links (stored XSS).
const url = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\//i.test(v) || /^\/files\/[a-z0-9]+$/.test(v), "Links must start with https://")
  .default("");

const base = { id: z.string().min(1).max(40), title: str(80), hidden: z.boolean().default(false) };

export const SectionSchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("about"), body: str(5000) }),
  z.object({ ...base, type: z.literal("schedule"), items: z.array(z.object({ time: str(20), title: str(120), detail: str(400) })).max(40).default([]) }),
  z.object({ ...base, type: z.literal("speakers"), items: z.array(z.object({ name: str(80), role: str(120), photo: url, bio: str(400) })).max(30).default([]) }),
  z.object({ ...base, type: z.literal("sponsors"), items: z.array(z.object({ name: str(80), tier: str(40), logo: url, link: url })).max(30).default([]) }),
  z.object({ ...base, type: z.literal("venue"), address: str(400), mapLink: url, notes: str(1000) }),
  z.object({ ...base, type: z.literal("gallery"), images: z.array(z.object({ src: url, caption: str(120) })).max(12).default([]) }),
  z.object({ ...base, type: z.literal("faqs"), items: z.array(z.object({ q: str(200), a: str(1000) })).max(30).default([]) }),
  z.object({ ...base, type: z.literal("contact"), email: str(120), phone: str(30), note: str(400) }),
]);
export type Section = z.infer<typeof SectionSchema>;

export const ACCENTS = ["#D23A1F", "#1E6A3B", "#1F4E8C", "#7A2E8E", "#B7791F", "#151412"] as const;

export const PageSchema = z.object({
  template: z.enum(["poster", "program"]).default("poster"),
  theme: z
    .object({
      accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#D23A1F"),
      surface: z.enum(["paper", "white", "night"]).default("paper"),
      type: z.enum(["grotesk", "serif", "mono"]).default("grotesk"),
    })
    .default({}),
  headline: str(120),
  tagline: str(240),
  highlights: z.array(z.string().trim().max(80)).max(6).default([]),
  sections: z.array(SectionSchema).max(20).default([]),
});
export type PageConfig = z.infer<typeof PageSchema>;

export function newSection(type: SectionType, id: string): Section {
  const title = SECTION_LABEL[type];
  switch (type) {
    case "about": return { id, type, title, hidden: false, body: "" };
    case "schedule": return { id, type, title, hidden: false, items: [{ time: "", title: "", detail: "" }] };
    case "speakers": return { id, type, title, hidden: false, items: [{ name: "", role: "", photo: "", bio: "" }] };
    case "sponsors": return { id, type, title, hidden: false, items: [{ name: "", tier: "", logo: "", link: "" }] };
    case "venue": return { id, type, title, hidden: false, address: "", mapLink: "", notes: "" };
    case "gallery": return { id, type, title, hidden: false, images: [] };
    case "faqs": return { id, type, title, hidden: false, items: [{ q: "", a: "" }] };
    case "contact": return { id, type, title, hidden: false, email: "", phone: "", note: "" };
  }
}

/** Starting page for a new event, pre-filled from the event details so it is never blank. */
export function defaultPage(e: { name: string; description: string; venue: string; contactEmail: string; contactPhone: string }): PageConfig {
  return PageSchema.parse({
    headline: e.name,
    tagline: "",
    highlights: [],
    sections: [
      { ...newSection("about", "s1"), body: e.description },
      newSection("schedule", "s2"),
      { ...newSection("venue", "s3"), address: e.venue },
      newSection("faqs", "s4"),
      { ...newSection("contact", "s5"), email: e.contactEmail, phone: e.contactPhone },
    ],
  });
}

/** Read whatever is stored and fill gaps, so old or partial JSON never crashes a page. */
export function readPage(raw: unknown): PageConfig {
  const r = PageSchema.safeParse(raw);
  return r.success ? r.data : PageSchema.parse({});
}
