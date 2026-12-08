import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { loadEventForPage } from "@/lib/public-event";
import { EventPage } from "@/components/event-page";
import { RegisterForm } from "@/components/register-form";

// Public, no login. Drafts and taken-down events are 404 here; the organizer uses /preview instead.
export const dynamic = "force-dynamic";

async function load(slug: string) {
  const data = await loadEventForPage({ slug });
  if (!data || data.event.status === "DRAFT" || data.event.takenDown || !data.event.org.isActive) return null;
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return { title: "Event not found" };
  return {
    title: data.event.name,
    description: data.page.tagline || data.event.description.slice(0, 160),
    openGraph: data.event.bannerUrl ? { images: [data.event.bannerUrl] } : undefined,
  };
}

export default async function PublicEvent({ params }: { params: Promise<{ slug: string }> }) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const { event, page, fields, tickets, avail, closedText } = data;
  return (
    <EventPage
      event={event}
      page={page}
      formSlot={<RegisterForm slug={event.slug} fields={fields} tickets={tickets} open={avail.open} closedText={closedText} accent={page.theme.accent} />}
      banner={event.status === "CANCELLED" ? (
        <div className="bg-signal px-5 py-3 text-center font-mono text-[13px] uppercase tracking-[0.1em] text-white">This event has been cancelled</div>
      ) : null}
    />
  );
}
