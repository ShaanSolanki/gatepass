import { updateEvent } from "@/app/actions/events";
import { EventForm } from "@/components/event-form";
import { requireOwnedEvent } from "@/lib/auth";

export const metadata = { title: "Event details" };

export default async function DetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { event: e } = await requireOwnedEvent(id);
  return (
    <EventForm
      mode="edit"
      action={updateEvent.bind(null, e.id)}
      initial={{
        name: e.name, description: e.description, category: e.category, date: e.date.toISOString().slice(0, 10),
        startTime: e.startTime, endTime: e.endTime, mode: e.mode, venue: e.venue, onlineUrl: e.onlineUrl ?? "",
        organizerName: e.organizerName, contactEmail: e.contactEmail, contactPhone: e.contactPhone, videoUrl: e.videoUrl ?? "",
        slug: e.slug, bannerUrl: e.bannerUrl, logoUrl: e.logoUrl,
      }}
    />
  );
}
