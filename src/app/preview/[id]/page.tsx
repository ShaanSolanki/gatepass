import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwnedEvent } from "@/lib/auth";
import { loadEventForPage } from "@/lib/public-event";
import { EventPage } from "@/components/event-page";
import { RegisterForm } from "@/components/register-form";

export const metadata = { title: "Preview", robots: { index: false } };

// Organizer-only preview: renders the saved page exactly as the public sees it, even while it is a draft.
export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireOwnedEvent(id);
  const data = await loadEventForPage({ id });
  if (!data) notFound();
  const { event, page, fields, tickets } = data;
  return (
    <EventPage
      event={event}
      page={page}
      banner={
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-ink px-5 py-2 font-mono text-[12px] uppercase tracking-[0.08em] text-paper">
          <span>Preview · {event.status === "PUBLISHED" ? "this page is live" : "not public yet"}</span>
          <Link href={`/dashboard/events/${event.id}/landing`} className="underline underline-offset-2">Back to editor</Link>
        </div>
      }
      formSlot={<RegisterForm slug={event.slug} fields={fields} tickets={tickets} open accent={page.theme.accent} preview />}
    />
  );
}
