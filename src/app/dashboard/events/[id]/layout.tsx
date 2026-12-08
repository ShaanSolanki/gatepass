import Link from "next/link";
import { requireOwnedEvent } from "@/lib/auth";
import { StatusTag } from "@/components/ui";
import { fmtDate, fmtTime } from "@/lib/format";
import { EventTabs } from "./tabs";

export default async function EventLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { event } = await requireOwnedEvent(id);
  const publicUrl = `/event/${event.slug}`;

  return (
    <div>
      <div className="border-b border-ink pb-5">
        <Link href="/dashboard" className="label hover:text-signal">← All events</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <StatusTag status={event.status} />
              {event.takenDown ? <span className="border border-signal px-1.5 font-mono text-[10px] uppercase text-signal">Taken down by admin</span> : null}
            </div>
            <h1 className="mt-2 font-display text-[clamp(2rem,5vw,3.5rem)] font-extrabold uppercase leading-[0.9] tracking-tight [font-stretch:75%]">{event.name}</h1>
            <p className="mt-2 text-ink-mute">
              {fmtDate(event.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {fmtTime(event.startTime)}–{fmtTime(event.endTime)} ·{" "}
              {event.mode === "ONLINE" ? "Online" : event.venue}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/dashboard/events/${event.id}/preview`} className="btn-ghost btn-sm" target="_blank">Preview</Link>
            {event.status === "PUBLISHED" ? <Link href={publicUrl} className="btn-ghost btn-sm" target="_blank">Open public page ↗</Link> : null}
          </div>
        </div>
      </div>
      <EventTabs id={event.id} />
      <div className="pt-8">{children}</div>
    </div>
  );
}
