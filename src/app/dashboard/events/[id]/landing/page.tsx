import { requireOwnedEvent } from "@/lib/auth";
import { readPage } from "@/lib/page";
import { PageBuilder } from "./builder";

export const metadata = { title: "Landing page" };

export default async function LandingPageBuilder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { event } = await requireOwnedEvent(id);
  return (
    <PageBuilder
      eventId={event.id}
      initial={readPage(event.page)}
      event={{
        name: event.name, category: event.category, date: event.date.toISOString(), startTime: event.startTime, endTime: event.endTime,
        mode: event.mode, venue: event.venue, organizerName: event.organizerName, bannerUrl: event.bannerUrl, logoUrl: event.logoUrl, videoUrl: event.videoUrl,
      }}
    />
  );
}
