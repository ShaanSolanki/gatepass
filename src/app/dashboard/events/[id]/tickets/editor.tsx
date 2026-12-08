"use client";
import { useState, useTransition } from "react";
import { saveTickets } from "@/app/actions/events";
import { FormRow, Notice } from "@/components/ui";

type T = { id?: string; key: string; name: string; description: string; quantity: number; taken: number };
type Init = { maxCapacity: number | null; regOpensAt: string; regClosesAt: string; tickets: Omit<T, "key">[] };

let n = 0;
const key = () => `t${Date.now()}${n++}`;

export function TicketEditor({ eventId, initial }: { eventId: string; initial: Init }) {
  const [tickets, setTickets] = useState<T[]>(initial.tickets.map((t) => ({ ...t, key: t.id ?? key() })));
  const [cap, setCap] = useState(initial.maxCapacity ? String(initial.maxCapacity) : "");
  const [opens, setOpens] = useState(initial.regOpensAt);
  const [closes, setCloses] = useState(initial.regClosesAt);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, start] = useTransition();

  const sum = tickets.reduce((s, t) => s + (Number(t.quantity) || 0), 0);
  const capNum = cap ? Number(cap) : null;
  const effective = capNum != null ? Math.min(capNum, sum) : sum;

  const update = (k: string, patch: Partial<T>) => setTickets((ts) => ts.map((t) => (t.key === k ? { ...t, ...patch } : t)));

  function check(): string | null {
    if (tickets.length === 0) return "Keep at least one ticket category.";
    for (const t of tickets) {
      if (!t.name.trim()) return "Every ticket needs a name.";
      if (!Number.isInteger(Number(t.quantity)) || Number(t.quantity) < 1) return `"${t.name}": quantity must be a whole number, at least 1.`;
      if (Number(t.quantity) < t.taken) return `"${t.name}" already has ${t.taken} registrations.`;
    }
    if (cap && (!Number.isInteger(capNum) || capNum! < 1)) return "The event limit must be a whole number, at least 1.";
    if (opens && closes && closes <= opens) return "Registrations must close after they open.";
    return null;
  }

  function save() {
    const e = check();
    if (e) return setMsg({ tone: "error", text: e });
    // datetime-local values are IST wall time; send them with the +05:30 offset so the server stores the right instant.
    const ist = (v: string) => (v ? `${v}:00+05:30` : null);
    start(async () => {
      const r = await saveTickets(eventId, JSON.stringify({
        maxCapacity: capNum,
        regOpensAt: ist(opens),
        regClosesAt: ist(closes),
        tickets: tickets.map((t) => ({ id: t.id, name: t.name, description: t.description, quantity: Number(t.quantity) })),
      }));
      if (r?.error) return setMsg({ tone: "error", text: r.error });
      // Use the saved rows so new categories get their real ids (the next save updates instead of re-creating them).
      if (Array.isArray(r?.data)) setTickets((r.data as Omit<T, "key">[]).map((t) => ({ ...t, key: t.id! })));
      setMsg({ tone: "ok", text: r?.ok ?? "Saved." });
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <section className="space-y-6 lg:col-span-7">
        <div className="flex items-end justify-between border-b border-ink pb-2">
          <h2 className="label">Ticket categories</h2>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setTickets((ts) => [...ts, { key: key(), name: "", description: "", quantity: 50, taken: 0 }])}>
            + Add category
          </button>
        </div>

        <ul className="space-y-5">
          {tickets.map((t, i) => (
            <li key={t.key} className="stub flex">
              <div className="flex w-[4.5rem] shrink-0 flex-col items-center justify-center py-4">
                <span className="font-mono text-[10px] text-ink-mute">No.</span>
                <span className="font-display text-3xl font-extrabold leading-none [font-stretch:70%]">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <span className="stub-perf" aria-hidden />
              <div className="grid flex-1 gap-3 p-4 pl-6 sm:grid-cols-[1fr_7rem]">
                <input aria-label="Ticket name" value={t.name} placeholder="General / Student / VIP" onChange={(e) => update(t.key, { name: e.target.value })} className="field font-semibold" />
                <input aria-label="Seats" type="number" min={Math.max(1, t.taken)} value={t.quantity} onChange={(e) => update(t.key, { quantity: Number(e.target.value) })} className="field font-mono tabular-nums" />
                <input aria-label="Who is this for" value={t.description} placeholder="Who is it for? (optional)" onChange={(e) => update(t.key, { description: e.target.value })} className="field text-[14px] sm:col-span-2" />
                <div className="flex items-center justify-between sm:col-span-2">
                  <span className="font-mono text-[11px] text-ink-mute">
                    {t.taken ? `${t.taken} registered · ${Math.max(0, t.quantity - t.taken)} left` : "No registrations yet"}
                  </span>
                  <div className="flex gap-1">
                    <button type="button" className="btn-ghost btn-sm" disabled={i === 0} aria-label="Move up"
                      onClick={() => setTickets((ts) => { const c = [...ts]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c; })}>↑</button>
                    <button type="button" className="btn-ghost btn-sm" disabled={i === tickets.length - 1} aria-label="Move down"
                      onClick={() => setTickets((ts) => { const c = [...ts]; [c[i + 1], c[i]] = [c[i], c[i + 1]]; return c; })}>↓</button>
                    <button type="button" className="btn-danger btn-sm" disabled={t.taken > 0 || tickets.length === 1}
                      title={t.taken > 0 ? "Has registrations; lower its quantity instead" : undefined}
                      onClick={() => setTickets((ts) => ts.filter((x) => x.key !== t.key))}>Remove</button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="space-y-6 lg:col-span-5">
        <h2 className="label border-b border-ink pb-2">Limits & dates</h2>
        <FormRow label="Event-wide limit (optional)" htmlFor="cap" hint="Stops registrations at this number even if categories still have seats.">
          <input id="cap" type="number" min={1} value={cap} onChange={(e) => setCap(e.target.value)} placeholder={`No limit (categories add up to ${sum})`} className="field font-mono" />
        </FormRow>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormRow label="Registrations open (IST)" htmlFor="opens" hint="Empty = open as soon as published.">
            <input id="opens" type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} className="field" />
          </FormRow>
          <FormRow label="Registrations close (IST)" htmlFor="closes" hint="Empty = open until you close them.">
            <input id="closes" type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} className="field" />
          </FormRow>
        </div>
        <div className="border-y border-ink py-4">
          <p className="label">Total seats on sale</p>
          <p className="font-display text-6xl font-extrabold leading-none tabular-nums [font-stretch:70%]">{effective}</p>
          <p className="mt-1 text-[13px] text-ink-mute">
            {capNum != null && capNum < sum ? `Capped by the event limit (categories add up to ${sum}).` : "Sum of all categories."}
          </p>
        </div>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <button type="button" onClick={save} disabled={busy} className="btn-primary w-full">{busy ? "Saving…" : "Save tickets"}</button>
      </aside>
    </div>
  );
}
