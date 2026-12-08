import Link from "next/link";
import { db } from "@/lib/db";
import { requireOwnedEvent } from "@/lib/auth";
import { findParticipants, participantWhere, type ParticipantFilter } from "@/lib/participants";
import { availability, CLOSED_COPY, seatsLeftFor } from "@/lib/availability";
import { answerText, type Answer } from "@/lib/fields";
import { fmtDateTime } from "@/lib/format";
import { Empty, Notice } from "@/components/ui";
import { readPage } from "@/lib/page";
import { EventActions } from "./actions";
import { CopyLink } from "./copy-link";
import { DailyChart } from "@/components/daily-chart";

const PAGE_SIZE = 50;

export default async function EventOverview({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<ParticipantFilter & { page?: string; created?: string; deleteError?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { event } = await requireOwnedEvent(id);
  const pageNo = Math.max(1, Number(sp.page) || 1);
  const filter: ParticipantFilter = { q: sp.q, ticket: sp.ticket, from: sp.from, to: sp.to };

  const [tickets, fieldsCount, total, filteredCount, rows] = await Promise.all([
    db.ticketCategory.findMany({ where: { eventId: id }, orderBy: { position: "asc" }, include: { _count: { select: { registrations: true } } } }),
    db.formField.count({ where: { eventId: id } }),
    db.registration.count({ where: { eventId: id } }),
    db.registration.count({ where: participantWhere(id, filter) }),
    findParticipants(id, filter, PAGE_SIZE, (pageNo - 1) * PAGE_SIZE),
  ]);
  // Registrations per day (IST) from the first registration to today, with empty days filled in.
  const perDay = await db.$queryRaw<{ day: Date; n: bigint }[]>`
    SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata') AS day, count(*) AS n
    FROM "Registration" WHERE "eventId" = ${id} GROUP BY 1 ORDER BY 1`;
  const days: { day: string; n: number }[] = [];
  if (perDay.length) {
    const counts = new Map(perDay.map((r) => [r.day.toISOString().slice(0, 10), Number(r.n)]));
    const start = new Date(perDay[0].day.toISOString().slice(0, 10) + "T00:00:00Z");
    const end = new Date(new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10) + "T00:00:00Z");
    for (let d = start; d <= end && days.length < 90; d = new Date(d.getTime() + 86_400_000)) {
      const k = d.toISOString().slice(0, 10);
      days.push({ day: k, n: counts.get(k) ?? 0 });
    }
  }
  const withCount = tickets.map((t) => ({ ...t, taken: t._count.registrations }));
  const avail = availability(event, withCount);
  const page = readPage(event.page);
  const filtering = !!(filter.q || filter.ticket || filter.from || filter.to);
  const qs = new URLSearchParams(Object.entries(filter).filter(([, v]) => v) as [string, string][]).toString();
  const pages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));

  const checklist = [
    ["Details", true, "details"],
    ["Landing page", page.sections.length > 0, "landing"],
    ["Registration form", fieldsCount > 0, "form"],
    ["Tickets", tickets.length > 0, "tickets"],
    ["Published", event.status === "PUBLISHED", ""],
  ] as const;

  return (
    <div className="space-y-12">
      {sp.created ? (
        <Notice tone="ok">
          Draft created. Next: shape the <Link className="underline" href={`/dashboard/events/${id}/landing`}>landing page</Link>, check the{" "}
          <Link className="underline" href={`/dashboard/events/${id}/form`}>form</Link> and <Link className="underline" href={`/dashboard/events/${id}/tickets`}>tickets</Link>, then publish.
        </Notice>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-12">
        <section className="lg:col-span-8">
          <h2 className="label border-b border-ink pb-2">Seats</h2>
          <div className="grid grid-cols-3 divide-x divide-rule border-b border-rule">
            {[
              ["Registered", total],
              ["Seats left", avail.seatsLeft ?? "—"],
              ["Limit", event.maxCapacity ?? tickets.reduce((n, t) => n + t.quantity, 0)],
            ].map(([k, v]) => (
              <div key={String(k)} className="px-4 py-4 first:pl-0">
                <p className="label">{k}</p>
                <p className="font-display text-5xl font-extrabold leading-none tabular-nums [font-stretch:70%]">{v}</p>
              </div>
            ))}
          </div>
          <ul className="mt-6 space-y-4">
            {withCount.map((t) => {
              const pct = t.quantity ? Math.min(100, Math.round((t.taken / t.quantity) * 100)) : 0;
              return (
                <li key={t.id}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{t.name}</span>
                    <span className="font-mono text-[12px] tabular-nums text-ink-mute">
                      {t.taken} / {t.quantity} · {seatsLeftFor(t)} left
                    </span>
                  </div>
                  <div className="mt-1 h-2 border border-ink bg-sheet" aria-hidden>
                    <div className={`h-full ${pct >= 100 ? "bg-signal" : "bg-ink"}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          {days.length ? (
            <div className="mt-8">
              <h3 className="label mb-2">Registrations per day</h3>
              <DailyChart days={days} />
            </div>
          ) : null}
          {!avail.open ? <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.06em] text-hold">Public page says: {CLOSED_COPY[avail.reason]}</p> : null}
        </section>

        <aside className="space-y-8 lg:col-span-4">
          <div>
            <h2 className="label border-b border-ink pb-2">Setup</h2>
            <ol>
              {checklist.map(([label, done, href], i) => (
                <li key={label} className="flex items-center gap-3 border-b border-rule py-2.5">
                  <span className="font-mono text-[11px] text-ink-faint">{String(i + 1).padStart(2, "0")}</span>
                  {href ? <Link href={`/dashboard/events/${id}/${href}`} className="hover:text-signal">{label}</Link> : <span>{label}</span>}
                  <span className={`ml-auto font-mono text-[11px] uppercase ${done ? "text-go" : "text-ink-faint"}`}>{done ? "done" : "to do"}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="label border-b border-ink pb-2">Public link</h2>
            <CopyLink path={`/event/${event.slug}`} live={event.status === "PUBLISHED" && !event.takenDown} />
          </div>
          <EventActions id={event.id} status={event.status} slug={event.slug} deleteError={!!sp.deleteError} total={total} />
        </aside>
      </div>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink pb-2">
          <h2 className="label">Participants · {filtering ? `${filteredCount} of ${total}` : total}</h2>
          <a href={`/dashboard/events/${id}/export${qs ? `?${qs}` : ""}`} className="btn-ghost btn-sm">Export CSV{filtering ? " (filtered)" : ""}</a>
        </div>

        <form className="grid gap-3 border-b border-rule py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto_auto]" role="search">
          <input name="q" defaultValue={filter.q} placeholder="Search name, email, phone or code" className="field" aria-label="Search participants" />
          <select name="ticket" defaultValue={filter.ticket ?? ""} className="field" aria-label="Ticket category">
            <option value="">All tickets</option>
            {tickets.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <input type="date" name="from" defaultValue={filter.from} className="field" aria-label="Registered from" />
          <input type="date" name="to" defaultValue={filter.to} className="field" aria-label="Registered until" />
          <div className="flex gap-2">
            <button className="btn-primary">Filter</button>
            {filtering ? <Link href={`/dashboard/events/${id}`} className="btn-ghost">Clear</Link> : null}
          </div>
        </form>

        {rows.length === 0 ? (
          <div className="pt-6">
            {filtering ? <Empty title="No matches">Nobody matches these filters. Try a shorter search or clear the dates.</Empty>
              : <Empty title="No one yet">Once the event is published, every registration lands here with its answers.</Empty>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-ink">
                  {["Code", "Name", "Email", "Phone", "Ticket", "Registered", ""].map((h) => <th key={h} className="label py-2 pr-4 font-normal">{h}</th>)}
                </tr>
              </thead>
              {rows.map((r) => {
                const answers = (r.answers as Answer[]) ?? [];
                return (
                  <tbody key={r.id} className="border-b border-rule">
                    <tr className="align-top">
                      <td className="py-3 pr-4 font-mono text-[12px]">{r.code}</td>
                      <td className="py-3 pr-4 font-medium">{r.name}</td>
                      <td className="py-3 pr-4">{r.email}</td>
                      <td className="py-3 pr-4 font-mono text-[13px]">{r.phone || "—"}</td>
                      <td className="py-3 pr-4">{r.ticket.name}</td>
                      <td className="py-3 pr-4 font-mono text-[12px] text-ink-mute">{fmtDateTime(r.createdAt)}</td>
                      <td className="py-3">
                        <details className="group">
                          <summary className="cursor-pointer list-none font-mono text-[11px] uppercase text-ink-mute hover:text-signal">
                            <span className="group-open:hidden">All answers</span><span className="hidden group-open:inline">Hide</span>
                          </summary>
                          <dl className="mt-3 w-[min(28rem,80vw)] border border-ink bg-sheet p-4 text-[13px]">
                            {answers.map((a) => (
                              <div key={a.fieldId} className="grid grid-cols-[9rem_1fr] gap-2 border-b border-rule py-1.5 last:border-0">
                                <dt className="text-ink-mute">{a.label}</dt>
                                <dd className="break-words">{answerText(a) || "—"}</dd>
                              </div>
                            ))}
                          </dl>
                        </details>
                      </td>
                    </tr>
                  </tbody>
                );
              })}
            </table>
          </div>
        )}

        {pages > 1 ? (
          <nav className="flex items-center gap-3 pt-4 font-mono text-[12px]" aria-label="Pages">
            {pageNo > 1 ? <Link className="btn-ghost btn-sm" href={`?${qs}${qs ? "&" : ""}page=${pageNo - 1}`}>← Newer</Link> : null}
            <span>Page {pageNo} of {pages}</span>
            {pageNo < pages ? <Link className="btn-ghost btn-sm" href={`?${qs}${qs ? "&" : ""}page=${pageNo + 1}`}>Older →</Link> : null}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
