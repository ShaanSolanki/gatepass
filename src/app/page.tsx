import Link from "next/link";
import { Wordmark } from "@/components/ui";
import { currentOrg } from "@/lib/auth";

export default async function Home() {
  const org = await currentOrg();
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 sm:px-8">
      <header className="flex items-center justify-between border-b border-ink py-4">
        <Wordmark />
        <nav className="flex gap-2">
          {org ? (
            <Link href="/dashboard" className="btn-primary btn-sm">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">Log in</Link>
              <Link href="/signup" className="btn-primary btn-sm">Register</Link>
            </>
          )}
        </nav>
      </header>

      <main className="grid flex-1 gap-10 py-12 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-8">
          <p className="label">Event pages · registration · guest lists</p>
          <h1 className="mt-4 font-display text-[clamp(3rem,10vw,7.5rem)] font-extrabold uppercase leading-[0.85] tracking-tight [font-stretch:65%]">
            Your event,<br />one link,<br /><span className="text-signal">a full room.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg text-ink-soft">
            Build the event page without code, choose what to ask people, set how many seats each ticket type has, and share
            one link. Gatepass closes the doors when the seats run out.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={org ? "/dashboard/events/new" : "/signup"} className="btn-primary">Create an event</Link>
            <Link href="/login" className="btn-ghost">I already have an account</Link>
          </div>
        </div>

        <ol className="self-end border-t border-ink lg:col-span-4">
          {[
            ["01", "Page", "Pick a layout, reorder sections, set colours and type. Preview before it goes live."],
            ["02", "Form", "Short text to checkboxes. Mark what is required. Validation runs in the browser and on the server."],
            ["03", "Tickets", "General, Student, VIP. Each with its own seat count, plus one cap for the event."],
            ["04", "List", "Search, filter, export to CSV. Every guest gets a code and a QR ticket by email."],
          ].map(([n, t, d]) => (
            <li key={n} className="grid grid-cols-[3rem_1fr] gap-x-3 border-b border-rule py-4">
              <span className="font-mono text-[12px] text-signal">{n}</span>
              <div>
                <p className="font-display text-xl font-bold uppercase [font-stretch:80%]">{t}</p>
                <p className="mt-1 text-[14px] text-ink-mute">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </main>

      <footer className="border-t border-rule py-4 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-mute">
        Gatepass · built for the Addon Shareware assignment
      </footer>
    </div>
  );
}
