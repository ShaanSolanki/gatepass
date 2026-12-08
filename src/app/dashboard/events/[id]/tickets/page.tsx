import { db } from "@/lib/db";
import { requireOwnedEvent } from "@/lib/auth";
import { TicketEditor } from "./editor";

export const metadata = { title: "Tickets" };

// datetime-local inputs work in local time; we show and accept IST.
function toLocalIST(d: Date | null) {
  if (!d) return "";
  return new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 16);
}

export default async function TicketsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { event } = await requireOwnedEvent(id);
  const tickets = await db.ticketCategory.findMany({
    where: { eventId: id },
    orderBy: { position: "asc" },
    include: { _count: { select: { registrations: true } } },
  });
  return (
    <TicketEditor
      eventId={id}
      initial={{
        maxCapacity: event.maxCapacity,
        regOpensAt: toLocalIST(event.regOpensAt),
        regClosesAt: toLocalIST(event.regClosesAt),
        tickets: tickets.map((t) => ({ id: t.id, name: t.name, description: t.description, quantity: t.quantity, taken: t._count.registrations })),
      }}
    />
  );
}
