import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { readPage } from "@/lib/page";
import { fmtDate, fmtTime } from "@/lib/format";
import { PrintButton } from "./print";

export const metadata = { title: "Your ticket", robots: { index: false } };

// Confirmation page + downloadable ticket. The URL carries the random registration code,
// which is the only way to reach it (codes are 6 random characters from a 31-letter alphabet).
export default async function TicketPage({ params, searchParams }: { params: Promise<{ slug: string; code: string }>; searchParams: Promise<{ new?: string }> }) {
  const { slug, code } = await params;
  const { new: fresh } = await searchParams;
  const reg = await db.registration.findUnique({
    where: { code: code.toUpperCase() },
    include: { ticket: { select: { name: true } }, event: true },
  });
  if (!reg || reg.event.slug !== slug) notFound();
  const e = reg.event;
  const accent = readPage(e.page).theme.accent;
  const qr = await QRCode.toDataURL(reg.code, { margin: 1, width: 360, color: { dark: "#151412", light: "#FBFAF7" } });

  return (
    <div className="min-h-screen bg-paper px-5 py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-3xl">
        {fresh ? (
          <div className="mb-8 print:hidden">
            <p className="label" style={{ color: accent }}>Registration confirmed</p>
            <h1 className="mt-1 font-display text-5xl font-extrabold uppercase leading-none tracking-tight [font-stretch:70%]">You&apos;re in, {reg.name.split(" ")[0]}.</h1>
            <p className="mt-3 text-ink-mute">We emailed a copy to <b className="text-ink">{reg.email}</b>. Show the QR code at the entrance.</p>
          </div>
        ) : null}

        <article className="stub flex flex-col sm:flex-row" aria-label="Ticket">
          <div className="flex flex-1 flex-col p-6 sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: accent }}>{e.category} · {e.organizerName}</p>
            <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-[0.9] tracking-tight [font-stretch:70%]">{e.name}</h2>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-[14px]">
              <div><dt className="label">Name</dt><dd className="font-medium">{reg.name}</dd></div>
              <div><dt className="label">Ticket</dt><dd className="font-medium">{reg.ticket.name}</dd></div>
              <div><dt className="label">Date</dt><dd>{fmtDate(e.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</dd></div>
              <div><dt className="label">Time</dt><dd>{fmtTime(e.startTime)} – {fmtTime(e.endTime)}</dd></div>
              <div className="col-span-2"><dt className="label">Where</dt><dd>{e.mode === "ONLINE" ? "Online (link sent by email)" : e.venue}</dd></div>
            </dl>
            {e.status === "CANCELLED" ? <p className="mt-6 border-l-4 border-signal pl-3 font-medium text-signal">This event has been cancelled.</p> : null}
          </div>
          <div className="relative flex flex-col items-center justify-center gap-3 border-t border-dashed border-ink/40 p-6 sm:w-64 sm:border-l sm:border-t-0">
            <img src={qr} alt={`QR code for ${reg.code}`} className="h-44 w-44" />
            <p className="font-mono text-lg tracking-[0.15em]">{reg.code}</p>
          </div>
        </article>

        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <PrintButton />
          <a href={qr} download={`${reg.code}.png`} className="btn-ghost">Save QR image</a>
          <Link href={`/event/${e.slug}`} className="btn-ghost">Back to event page</Link>
        </div>
      </div>
    </div>
  );
}
