import { createEvent } from "@/app/actions/events";
import { EventForm } from "@/components/event-form";
import { requireOrg } from "@/lib/auth";

export const metadata = { title: "New event" };

export default async function NewEvent() {
  const org = await requireOrg();
  return (
    <div>
      <p className="label">New event</p>
      <h1 className="mb-10 mt-1 border-b border-ink pb-6 font-display text-5xl font-extrabold uppercase leading-none tracking-tight [font-stretch:75%]">
        Set up the basics
      </h1>
      <EventForm
        mode="create"
        action={createEvent}
        initial={{
          name: "", description: "", category: "", date: "", startTime: "10:00", endTime: "17:00", mode: "OFFLINE",
          venue: "", onlineUrl: "", organizerName: org.name, contactEmail: org.email, contactPhone: org.phone, videoUrl: "",
          logoUrl: org.logoUrl,
        }}
      />
    </div>
  );
}
