import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { currentOrg } from "@/lib/auth";
import { findParticipants } from "@/lib/participants";
import { answerText, type Answer } from "@/lib/fields";

// CSV export of the participants table, with the same filters as the screen.
// Columns: fixed ones first, then one column per form field (current fields, in form order),
// plus columns for answers to fields that were deleted after people registered.

function cell(v: unknown) {
  let s = String(v ?? "");
  // Stop spreadsheet formula injection: a value starting with = + - @ would run as a formula in Excel.
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const org = await currentOrg();
  if (!org) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const event = await db.event.findFirst({ where: { id, orgId: org.id }, select: { id: true, slug: true } });
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const sp = req.nextUrl.searchParams;
  const [fields, rows] = await Promise.all([
    db.formField.findMany({ where: { eventId: id }, orderBy: { position: "asc" } }),
    findParticipants(id, { q: sp.get("q") ?? undefined, ticket: sp.get("ticket") ?? undefined, from: sp.get("from") ?? undefined, to: sp.get("to") ?? undefined }),
  ]);

  const cols = fields.filter((f) => !f.systemKey).map((f) => ({ id: f.id, label: f.label }));
  const known = new Set(fields.map((f) => f.id));
  for (const r of rows)
    for (const a of (r.answers as Answer[]) ?? [])
      if (!known.has(a.fieldId)) {
        known.add(a.fieldId);
        cols.push({ id: a.fieldId, label: `${a.label} (removed field)` });
      }

  const header = ["Registration code", "Name", "Email", "Phone", "Ticket", "Registered at (UTC)", ...cols.map((c) => c.label)];
  const lines = [header.map(cell).join(",")];
  for (const r of rows) {
    const map = new Map(((r.answers as Answer[]) ?? []).map((a) => [a.fieldId, answerText(a)]));
    lines.push([r.code, r.name, r.email, r.phone, r.ticket.name, r.createdAt.toISOString(), ...cols.map((c) => map.get(c.id) ?? "")].map(cell).join(","));
  }

  // BOM so Excel opens UTF-8 (names in Hindi, Marathi etc.) correctly.
  return new NextResponse("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-participants.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
