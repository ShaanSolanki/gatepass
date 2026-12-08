import { describe, expect, it } from "vitest";
import { availability } from "@/lib/availability";
import { PageSchema, readPage } from "@/lib/page";
import { slugify } from "@/lib/slug";

const ev = (p: Record<string, unknown> = {}) => ({ status: "PUBLISHED", takenDown: false, maxCapacity: null, regOpensAt: null, regClosesAt: null, ...p }) as never;
const t = (quantity: number, taken: number) => ({ id: String(quantity), eventId: "e", name: "T", description: "", quantity, position: 0, taken });

describe("availability", () => {
  it("is open while seats remain and sums seats across categories", () => {
    expect(availability(ev(), [t(10, 3), t(5, 5)])).toEqual({ open: true, seatsLeft: 7 });
  });

  it("closes when every category is full", () => {
    expect(availability(ev(), [t(2, 2)])).toMatchObject({ open: false, reason: "full", seatsLeft: 0 });
  });

  it("lets the event-wide cap win over category seats", () => {
    expect(availability(ev({ maxCapacity: 4 }), [t(10, 3), t(10, 0)])).toEqual({ open: true, seatsLeft: 1 });
    expect(availability(ev({ maxCapacity: 3 }), [t(10, 3)])).toMatchObject({ open: false, reason: "full" });
  });

  it("respects registration dates", () => {
    const now = new Date("2027-01-10T12:00:00Z");
    expect(availability(ev({ regOpensAt: new Date("2027-01-11T00:00:00Z") }), [t(5, 0)], now)).toMatchObject({ open: false, reason: "not_started" });
    expect(availability(ev({ regClosesAt: new Date("2027-01-10T00:00:00Z") }), [t(5, 0)], now)).toMatchObject({ open: false, reason: "ended" });
  });

  it("is closed for drafts, closed, cancelled and taken-down events", () => {
    for (const [p, reason] of [[{ status: "DRAFT" }, "draft"], [{ status: "CLOSED" }, "closed"], [{ status: "CANCELLED" }, "cancelled"], [{ takenDown: true }, "takendown"]] as const)
      expect(availability(ev(p), [t(5, 0)])).toMatchObject({ open: false, reason });
  });
});

describe("page config", () => {
  it("rejects javascript: links so a sponsor link cannot run script on the public page", () => {
    const bad = { sections: [{ id: "s", type: "sponsors", title: "S", items: [{ name: "X", tier: "", logo: "", link: "javascript:alert(1)" }] }] };
    expect(PageSchema.safeParse(bad).success).toBe(false);
  });

  it("falls back to a safe default instead of crashing on broken JSON", () => {
    expect(readPage({ template: "nope" }).template).toBe("poster");
  });
});

describe("slugify", () => {
  it("makes readable URLs", () => {
    expect(slugify("TechFest 2027!")).toBe("techfest-2027");
    expect(slugify("  Café   Meetup ")).toBe("cafe-meetup");
    expect(slugify("###")).toBe("event");
  });
});
