import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { adminLogout, setOrgActive, setTakenDown } from "@/app/actions/admin";
import { StatusTag, Wordmark } from "@/components/ui";
import { Submit } from "@/components/submit";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  await requireAdmin();
  const [orgs, events, totalRegs] = await Promise.all([
    db.organization.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { events: true } } } }),
    db.event.findMany({ orderBy: { createdAt: "desc" }, include: { org: { select: { name: true } }, _count: { select: { registrations: true } } } }),
    db.registration.count(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
      <header className="flex items-center justify-between border-b border-ink pb-3">
        <div className="flex items-center gap-4"><Wordmark href="/admin" small /><span className="label">Platform admin</span></div>
        <form action={adminLogout}><button className="btn-ghost btn-sm">Log out</button></form>
      </header>

      <section className="grid grid-cols-3 divide-x divide-rule border-b border-rule">
        {[["Organizations", orgs.length], ["Events", events.length], ["Registrations", totalRegs]].map(([k, v]) => (
          <div key={String(k)} className="px-4 py-5 first:pl-0">
            <p className="label">{k}</p>
            <p className="font-display text-6xl font-extrabold leading-none tabular-nums [font-stretch:70%]">{v}</p>
          </div>
        ))}
      </section>

      <section className="mt-10">
        <h2 className="label border-b border-ink pb-2">Organizations</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead><tr className="border-b border-rule">{["Name", "Email", "Events", "Joined", "Status", ""].map((h) => <th key={h} className="label py-2 pr-4 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {orgs.map((o) => (
                <tr key={o.id} className="border-b border-rule">
                  <td className="py-2.5 pr-4 font-medium">{o.name}</td>
                  <td className="py-2.5 pr-4">{o.email}</td>
                  <td className="py-2.5 pr-4 font-mono">{o._count.events}</td>
                  <td className="py-2.5 pr-4 font-mono text-[12px]">{fmtDate(o.createdAt)}</td>
                  <td className="py-2.5 pr-4">{o.isActive ? <span className="text-go">Active</span> : <span className="text-signal">Deactivated</span>}</td>
                  <td className="py-2.5 text-right">
                    <form action={setOrgActive.bind(null, o.id, !o.isActive)}>
                      <Submit className={o.isActive ? "btn-danger btn-sm" : "btn-ghost btn-sm"} pending="…">{o.isActive ? "Deactivate" : "Activate"}</Submit>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="label border-b border-ink pb-2">Events</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead><tr className="border-b border-rule">{["Event", "Organization", "Date", "Status", "Reg.", ""].map((h) => <th key={h} className="label py-2 pr-4 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className={`border-b border-rule ${e.takenDown ? "opacity-60" : ""}`}>
                  <td className="py-2.5 pr-4">
                    {e.status !== "DRAFT" && !e.takenDown ? <Link href={`/event/${e.slug}`} target="_blank" className="font-medium hover:text-signal">{e.name}</Link> : <span className="font-medium">{e.name}</span>}
                    {e.takenDown ? <span className="ml-2 font-mono text-[10px] uppercase text-signal">taken down</span> : null}
                  </td>
                  <td className="py-2.5 pr-4">{e.org.name}</td>
                  <td className="py-2.5 pr-4 font-mono text-[12px]">{fmtDate(e.date)}</td>
                  <td className="py-2.5 pr-4"><StatusTag status={e.status} /></td>
                  <td className="py-2.5 pr-4 font-mono">{e._count.registrations}</td>
                  <td className="py-2.5 text-right">
                    <form action={setTakenDown.bind(null, e.id, !e.takenDown)}>
                      <Submit className={e.takenDown ? "btn-ghost btn-sm" : "btn-danger btn-sm"} pending="…">{e.takenDown ? "Restore" : "Take down"}</Submit>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
