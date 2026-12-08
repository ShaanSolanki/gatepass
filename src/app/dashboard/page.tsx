import Link from "next/link";
import { db } from "@/lib/db";
import { requireOrg } from "@/lib/auth";
import { Empty, Notice, StatusTag } from "@/components/ui";
import { fmtDate, fmtDateTime, fmtTime, todayIST } from "@/lib/format";

export const metadata = { title: "Overview" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const org = await requireOrg();
  const { deleted } = await searchParams;
  const today = todayIST();

  const [events, totalRegs, recent] = await Promise.all([
    db.event.findMany({
      where: { orgId: org.id },
      orderBy: { date: "asc" },
      include: { _count: { select: { registrations: true } } },
    }),
    db.registration.count({ where: { event: { orgId: org.id } } }),
    db.registration.findMany({
      where: { event: { orgId: org.id } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { event: { select: { id: true, name: true } }, ticket: { select: { name: true } } },
    }),
  ]);

  const upcoming = events.filter((e) => e.date >= today);
  const past = events.filter((e) => e.date < today).reverse();
  const active = events.filter((e) => e.status === "PUBLISHED" && e.date >= today).length;

  return (
    <div className="space-y-12">
      {deleted ? <Notice tone="ok">Event deleted.</Notice> : null}

      <section className="flex flex-wrap items-end justify-between gap-6 border-b border-ink pb-6">
        <div>
          <p className="label">Organization</p>
          <h1 className="mt-1 font-display text-5xl font-extrabold uppercase leading-none tracking-tight [font-stretch:75%]">{org.name}</h1>
        </div>
        <Link href="/dashboard/events/new" className="btn-primary">+ Create event</Link>
      </section>

      <section aria-label="Totals" className="grid grid-cols-3 divide-x divide-rule border-y border-rule">
        {[
          ["Events created", events.length],
          ["Live now", active],
          ["Registrations", totalRegs],
        ].map(([k, v]) => (
          <div key={k} className="px-4 py-5 first:pl-0">
            <p className="label">{k}</p>
            <p className="mt-1 font-display text-[clamp(2.5rem,6vw,4.5rem)] font-extrabold leading-none tabular-nums [font-stretch:70%]">{v}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-12 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          <EventList title="Upcoming" events={upcoming} empty={
            <Empty title="Nothing on the calendar">Create your first event. It starts as a draft, so nobody sees it until you publish.</Empty>
          } />
          {past.length ? <EventList title="Past" events={past} muted /> : null}
        </div>

        <section className="lg:col-span-4">
          <h2 className="label border-b border-ink pb-2">Recent registrations</h2>
          {recent.length === 0 ? (
            <p className="py-6 text-ink-mute">No registrations yet. They show up here as people sign up.</p>
          ) : (
            <ul>
              {recent.map((r) => (
                <li key={r.id} className="border-b border-rule py-3">
                  <div className="flex justify-between gap-2">
                    <span className="truncate font-medium">{r.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-ink-mute">{fmtDateTime(r.createdAt)}</span>
                  </div>
                  <Link href={`/dashboard/events/${r.event.id}`} className="block truncate text-[13px] text-ink-mute hover:text-signal">
                    {r.event.name} · {r.ticket.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

type Row = { id: string; name: string; date: Date; startTime: string; status: string; category: string; mode: string; venue: string; _count: { registrations: number } };

function EventList({ title, events, empty, muted }: { title: string; events: Row[]; empty?: React.ReactNode; muted?: boolean }) {
  return (
    <section>
      <h2 className="label border-b border-ink pb-2">{title} · {events.length}</h2>
      {events.length === 0 ? <div className="pt-4">{empty}</div> : (
        <ul className={muted ? "opacity-70" : ""}>
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/dashboard/events/${e.id}`} className="group grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 border-b border-rule py-4 hover:bg-sheet">
                <div className="border-r border-rule pr-3 text-center">
                  <p className="font-mono text-[11px] uppercase text-signal">{fmtDate(e.date, { month: "short" })}</p>
                  <p className="font-display text-3xl font-extrabold leading-none [font-stretch:75%]">{fmtDate(e.date, { day: "2-digit" })}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold group-hover:text-signal">{e.name}</p>
                  <p className="truncate text-[13px] text-ink-mute">
                    {e.category} · {fmtTime(e.startTime)} · {e.mode === "ONLINE" ? "Online" : e.venue}
                  </p>
                </div>
                <div className="text-right">
                  <StatusTag status={e.status} />
                  <p className="mt-1 font-mono text-[12px] tabular-nums">{e._count.registrations} reg.</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
