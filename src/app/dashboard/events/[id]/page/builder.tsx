"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { savePage, uploadPageImage } from "@/app/actions/events";
import { ACCENTS, newSection, SECTION_LABEL, SECTION_TYPES, type PageConfig, type Section, type SectionType } from "@/lib/page";
import { EventPage, type PageEvent } from "@/components/event-page";
import { Notice } from "@/components/ui";

let n = 0;
const sid = () => `s${Date.now().toString(36)}${n++}`;

export function PageBuilder({ eventId, initial, event }: { eventId: string; initial: PageConfig; event: PageEvent }) {
  const [page, setPage] = useState<PageConfig>(initial);
  const [open, setOpen] = useState<string | null>(initial.sections[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, start] = useTransition();
  const [drag, setDrag] = useState<number | null>(null);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = (p: Partial<PageConfig>) => { setDirty(true); setPage((pg) => ({ ...pg, ...p })); };
  const setTheme = (p: Partial<PageConfig["theme"]>) => set({ theme: { ...page.theme, ...p } });
  const setSection = (id: string, next: Section) => set({ sections: page.sections.map((x) => (x.id === id ? next : x)) });
  const moveSection = (from: number, to: number) => {
    if (to < 0 || to >= page.sections.length || from === to) return;
    const c = [...page.sections];
    const [m] = c.splice(from, 1);
    c.splice(to, 0, m);
    set({ sections: c });
  };

  function save() {
    start(async () => {
      const r = await savePage(eventId, JSON.stringify(page));
      if (r?.error) return setMsg({ tone: "error", text: r.error });
      setDirty(false);
      setMsg({ tone: "ok", text: r?.ok ?? "Saved." });
    });
  }

  return (
    <div className="grid gap-8 xl:grid-cols-12">
      {/* ---------- editor ---------- */}
      <div className="space-y-10 xl:col-span-5">
        <Panel title="Layout">
          <div className="grid grid-cols-2 gap-3">
            {(["poster", "program"] as const).map((t) => (
              <button key={t} type="button" onClick={() => set({ template: t })} aria-pressed={page.template === t}
                className={`border p-3 text-left ${page.template === t ? "border-ink bg-sheet" : "border-rule hover:border-ink/50"}`}>
                <TemplateThumb kind={t} />
                <span className="mt-2 block font-display text-lg font-bold uppercase [font-stretch:80%]">{t}</span>
                <span className="block text-[12px] text-ink-mute">{t === "poster" ? "Full-width banner, big title, one column." : "Two columns, form stays beside the content."}</span>
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Look">
          <div className="space-y-5">
            <div>
              <p className="label mb-2">Accent colour</p>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENTS.map((c) => (
                  <button key={c} type="button" onClick={() => setTheme({ accent: c })} aria-label={`Accent ${c}`}
                    className={`h-8 w-8 border ${page.theme.accent.toLowerCase() === c.toLowerCase() ? "outline outline-2 outline-offset-2 outline-ink" : "border-ink/30"}`}
                    style={{ background: c }} />
                ))}
                <label className="ml-2 flex items-center gap-2 font-mono text-[12px]">
                  <input type="color" value={page.theme.accent} onChange={(e) => setTheme({ accent: e.target.value })} className="h-8 w-10 cursor-pointer border border-ink/30 bg-transparent" />
                  {page.theme.accent.toUpperCase()}
                </label>
              </div>
            </div>
            <Segmented label="Background" value={page.theme.surface} onChange={(v) => setTheme({ surface: v })}
              options={[["paper", "Paper"], ["white", "White"], ["night", "Night"]]} />
            <Segmented label="Heading type" value={page.theme.type} onChange={(v) => setTheme({ type: v })}
              options={[["grotesk", "Condensed"], ["serif", "Serif"], ["mono", "Mono"]]} />
          </div>
        </Panel>

        <Panel title="Header">
          <div className="space-y-4">
            <Text label="Headline" value={page.headline} placeholder={event.name} onChange={(v) => set({ headline: v })} />
            <Text label="Tagline" value={page.tagline} onChange={(v) => set({ tagline: v })} long />
            <div>
              <p className="label mb-1.5">Highlights <span className="normal-case">(short tags, up to 6)</span></p>
              <div className="space-y-2">
                {page.highlights.map((h, i) => (
                  <div key={i} className="flex gap-2">
                    <input className="field" value={h} maxLength={80} placeholder="e.g. 48-hour hack" onChange={(e) => set({ highlights: page.highlights.map((x, xi) => (xi === i ? e.target.value : x)) })} />
                    <button type="button" className="btn-ghost btn-sm" onClick={() => set({ highlights: page.highlights.filter((_, xi) => xi !== i) })} aria-label="Remove highlight">✕</button>
                  </div>
                ))}
                {page.highlights.length < 6 ? <button type="button" className="btn-ghost btn-sm" onClick={() => set({ highlights: [...page.highlights, ""] })}>+ Highlight</button> : null}
              </div>
            </div>
            <p className="text-[13px] text-ink-mute">Banner and logo come from <Link href={`/dashboard/events/${eventId}/details`} className="underline">event details</Link>.</p>
          </div>
        </Panel>

        <Panel title={`Sections · ${page.sections.length}`}>
          <p className="mb-3 text-[13px] text-ink-mute">Drag a section by its number, or use the arrows. Hidden sections stay saved but don&apos;t show.</p>
          <ol className="space-y-2">
            {page.sections.map((sec, i) => {
              const isOpen = open === sec.id;
              return (
                <li key={sec.id}
                  onDragOver={(e) => { if (drag !== null) e.preventDefault(); }}
                  onDrop={() => { if (drag !== null) moveSection(drag, i); setDrag(null); }}
                  className={`border bg-sheet ${isOpen ? "border-ink" : "border-rule"} ${drag === i ? "opacity-40" : ""} ${sec.hidden ? "opacity-60" : ""}`}>
                  <div className="flex items-center gap-2 px-2 py-2">
                    <span draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)}
                      className="cursor-grab select-none px-1 font-mono text-[11px] text-ink-faint" title="Drag to reorder">⋮⋮ {String(i + 1).padStart(2, "0")}</span>
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(isOpen ? null : sec.id)}>
                      <span className="block truncate font-medium">{sec.title || SECTION_LABEL[sec.type]}</span>
                      <span className="font-mono text-[10px] uppercase text-ink-mute">{SECTION_LABEL[sec.type]}{sec.hidden ? " · hidden" : ""}</span>
                    </button>
                    <button type="button" className="btn-ghost btn-sm" disabled={i === 0} onClick={() => moveSection(i, i - 1)} aria-label="Move up">↑</button>
                    <button type="button" className="btn-ghost btn-sm" disabled={i === page.sections.length - 1} onClick={() => moveSection(i, i + 1)} aria-label="Move down">↓</button>
                    <button type="button" className="btn-ghost btn-sm" onClick={() => setSection(sec.id, { ...sec, hidden: !sec.hidden })}>{sec.hidden ? "Show" : "Hide"}</button>
                    <button type="button" className="btn-danger btn-sm" aria-label="Remove section"
                      onClick={() => { if (confirm(`Remove "${sec.title}"?`)) set({ sections: page.sections.filter((x) => x.id !== sec.id) }); }}>✕</button>
                  </div>
                  {isOpen ? (
                    <div className="border-t border-rule p-3">
                      <SectionEditor sec={sec} onChange={(next) => setSection(sec.id, next)} eventId={eventId} />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
          <div className="mt-4">
            <p className="label mb-2">Add section</p>
            <div className="flex flex-wrap gap-2">
              {SECTION_TYPES.map((t) => (
                <button key={t} type="button" className="btn-ghost btn-sm" onClick={() => { const s = newSection(t as SectionType, sid()); set({ sections: [...page.sections, s] }); setOpen(s.id); }}>
                  + {SECTION_LABEL[t]}
                </button>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      {/* ---------- live preview ---------- */}
      <div className="xl:col-span-7">
        <div className="xl:sticky xl:top-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-b-0 border-ink bg-ink px-3 py-2 text-paper">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em]">Live preview {dirty ? "· unsaved" : ""}</span>
            <div className="flex items-center gap-2">
              <Link href={`/preview/${eventId}`} target="_blank" className="font-mono text-[11px] uppercase underline underline-offset-2">Full page ↗</Link>
              <button type="button" onClick={save} disabled={busy} className="border border-paper bg-paper px-3 py-1 font-mono text-[11px] uppercase text-ink hover:bg-signal hover:text-paper disabled:opacity-60">
                {busy ? "Saving…" : "Save page"}
              </button>
            </div>
          </div>
          {msg ? <div className="border-x border-ink"><Notice tone={msg.tone}>{msg.text}</Notice></div> : null}
          <ScaledPreview>
            <EventPage event={event} page={page}
              ticketsSlot={<div className="border border-dashed p-6 text-center font-mono text-[12px] uppercase" style={{ borderColor: "var(--mute)", color: "var(--mute)" }}>Tickets and the registration form appear here</div>} />
          </ScaledPreview>
          {dirty ? <p className="mt-2 font-mono text-[11px] text-hold">Changes are only in this preview until you save.</p> : null}
        </div>
      </div>
    </div>
  );
}

/** Renders the page at a real desktop width (1200px) and scales it down to fit the column. */
function ScaledPreview({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [h, setH] = useState(600);
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (box.current) setScale(box.current.clientWidth / 1200);
      if (inner.current) setH(inner.current.scrollHeight);
    });
    if (box.current) ro.observe(box.current);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="max-h-[78vh] overflow-y-auto overflow-x-hidden border border-ink">
      <div style={{ height: h * scale }}>
        <div ref={inner} style={{ width: 1200, transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
      </div>
    </div>
  );
}

function TemplateThumb({ kind }: { kind: "poster" | "program" }) {
  return kind === "poster" ? (
    <div className="space-y-1 border border-ink/40 bg-paper p-1.5" aria-hidden>
      <div className="h-6 bg-ink/70" />
      <div className="h-3 w-3/4 bg-ink" />
      <div className="h-1 w-full bg-ink/20" /><div className="h-1 w-5/6 bg-ink/20" /><div className="h-1 w-2/3 bg-ink/20" />
    </div>
  ) : (
    <div className="grid grid-cols-[3fr_2fr] gap-1 border border-ink/40 bg-paper p-1.5" aria-hidden>
      <div className="space-y-1"><div className="h-3 bg-ink" /><div className="h-1 bg-ink/20" /><div className="h-1 bg-ink/20" /><div className="h-1 w-2/3 bg-ink/20" /><div className="h-1 bg-ink/20" /></div>
      <div className="border border-ink/50 p-0.5"><div className="h-1 bg-ink/30" /><div className="mt-0.5 h-1 bg-ink/30" /><div className="mt-1 h-2 bg-signal" /></div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="label mb-4 border-b border-ink pb-2">{title}</h2>
      {children}
    </section>
  );
}

function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div>
      <p className="label mb-2">{label}</p>
      <div className="inline-flex border border-ink" role="radiogroup" aria-label={label}>
        {options.map(([v, t]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
            className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] ${value === v ? "bg-ink text-paper" : "hover:bg-sheet"}`}>{t}</button>
        ))}
      </div>
    </div>
  );
}

function Text({ label, value, onChange, long, placeholder }: { label: string; value: string; onChange: (v: string) => void; long?: boolean; placeholder?: string }) {
  return (
    <label className="block space-y-1">
      <span className="label block">{label}</span>
      {long ? <textarea className="field" rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        : <input className="field" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );
}

function ImagePick({ eventId, value, onChange, label }: { eventId: string; value: string; onChange: (url: string) => void; label: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="space-y-1">
      <span className="label block">{label}</span>
      <div className="flex items-center gap-3">
        <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden border border-dashed border-ink/40 bg-paper">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <span className="font-mono text-[9px] uppercase text-ink-faint">none</span>}
        </div>
        <label className="btn-ghost btn-sm cursor-pointer">
          {busy ? "Uploading…" : value ? "Replace" : "Upload"}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 3 * 1024 * 1024) return setErr("Images must be 3 MB or smaller.");
              setBusy(true); setErr("");
              const fd = new FormData(); fd.set("file", f);
              const r = await uploadPageImage(eventId, fd);
              setBusy(false);
              if (r.error) setErr(r.error); else if (r.url) onChange(r.url);
              e.target.value = "";
            }} />
        </label>
        {value ? <button type="button" className="font-mono text-[11px] uppercase text-ink-mute hover:text-signal" onClick={() => onChange("")}>Clear</button> : null}
      </div>
      {err ? <p className="text-[12px] text-signal">{err}</p> : null}
    </div>
  );
}

/** Generic editor for list-style sections (schedule, speakers, sponsors, FAQs, gallery). */
function ItemList<T>({ items, onChange, blank, render, noun }: { items: T[]; onChange: (v: T[]) => void; blank: T; render: (it: T, set: (p: Partial<T>) => void) => React.ReactNode; noun: string }) {
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="border border-rule bg-paper p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-ink-faint">{noun} {i + 1}</span>
            <div className="flex gap-1">
              <button type="button" className="btn-ghost btn-sm" disabled={i === 0} onClick={() => { const c = [...items]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; onChange(c); }} aria-label="Move up">↑</button>
              <button type="button" className="btn-ghost btn-sm" disabled={i === items.length - 1} onClick={() => { const c = [...items]; [c[i + 1], c[i]] = [c[i], c[i + 1]]; onChange(c); }} aria-label="Move down">↓</button>
              <button type="button" className="btn-danger btn-sm" onClick={() => onChange(items.filter((_, xi) => xi !== i))} aria-label={`Remove ${noun}`}>✕</button>
            </div>
          </div>
          <div className="space-y-2">{render(it, (p) => onChange(items.map((x, xi) => (xi === i ? { ...x, ...p } : x))))}</div>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-sm" onClick={() => onChange([...items, { ...blank }])}>+ {noun}</button>
    </div>
  );
}

function SectionEditor({ sec, onChange, eventId }: { sec: Section; onChange: (s: Section) => void; eventId: string }) {
  const title = <Text label="Section title" value={sec.title} onChange={(v) => onChange({ ...sec, title: v })} />;
  switch (sec.type) {
    case "about":
      return <div className="space-y-3">{title}<Text label="Text" long value={sec.body} onChange={(v) => onChange({ ...sec, body: v })} /></div>;
    case "schedule":
      return (
        <div className="space-y-3">{title}
          <ItemList noun="Slot" items={sec.items} blank={{ time: "", title: "", detail: "" }} onChange={(items) => onChange({ ...sec, items })}
            render={(it, set) => (<>
              <div className="grid grid-cols-[6rem_1fr] gap-2">
                <input className="field font-mono" placeholder="10:00" value={it.time} onChange={(e) => set({ time: e.target.value })} aria-label="Time" />
                <input className="field" placeholder="What happens" value={it.title} onChange={(e) => set({ title: e.target.value })} aria-label="Title" />
              </div>
              <input className="field" placeholder="Details (optional)" value={it.detail} onChange={(e) => set({ detail: e.target.value })} aria-label="Details" />
            </>)} />
        </div>
      );
    case "speakers":
      return (
        <div className="space-y-3">{title}
          <ItemList noun="Speaker" items={sec.items} blank={{ name: "", role: "", photo: "", bio: "" }} onChange={(items) => onChange({ ...sec, items })}
            render={(it, set) => (<>
              <div className="grid grid-cols-2 gap-2">
                <input className="field" placeholder="Name" value={it.name} onChange={(e) => set({ name: e.target.value })} aria-label="Name" />
                <input className="field" placeholder="Role / company" value={it.role} onChange={(e) => set({ role: e.target.value })} aria-label="Role" />
              </div>
              <textarea className="field" rows={2} placeholder="Short bio (optional)" value={it.bio} onChange={(e) => set({ bio: e.target.value })} aria-label="Bio" />
              <ImagePick eventId={eventId} label="Photo" value={it.photo} onChange={(photo) => set({ photo })} />
            </>)} />
        </div>
      );
    case "sponsors":
      return (
        <div className="space-y-3">{title}
          <ItemList noun="Sponsor" items={sec.items} blank={{ name: "", tier: "", logo: "", link: "" }} onChange={(items) => onChange({ ...sec, items })}
            render={(it, set) => (<>
              <div className="grid grid-cols-2 gap-2">
                <input className="field" placeholder="Name" value={it.name} onChange={(e) => set({ name: e.target.value })} aria-label="Sponsor name" />
                <input className="field" placeholder="Tier (Gold, Partner…)" value={it.tier} onChange={(e) => set({ tier: e.target.value })} aria-label="Tier" />
              </div>
              <input className="field" placeholder="https://website (optional)" value={it.link} onChange={(e) => set({ link: e.target.value })} aria-label="Link" />
              <ImagePick eventId={eventId} label="Logo" value={it.logo} onChange={(logo) => set({ logo })} />
            </>)} />
        </div>
      );
    case "venue":
      return (
        <div className="space-y-3">{title}
          <Text label="Address" long value={sec.address} onChange={(v) => onChange({ ...sec, address: v })} />
          <Text label="Map link (optional)" value={sec.mapLink} placeholder="https://maps.google.com/…" onChange={(v) => onChange({ ...sec, mapLink: v })} />
          <Text label="How to get there / parking (optional)" long value={sec.notes} onChange={(v) => onChange({ ...sec, notes: v })} />
        </div>
      );
    case "gallery":
      return (
        <div className="space-y-3">{title}
          <ItemList noun="Image" items={sec.images} blank={{ src: "", caption: "" }} onChange={(images) => onChange({ ...sec, images })}
            render={(it, set) => (<>
              <ImagePick eventId={eventId} label="Image" value={it.src} onChange={(src) => set({ src })} />
              <input className="field" placeholder="Caption (optional)" value={it.caption} onChange={(e) => set({ caption: e.target.value })} aria-label="Caption" />
            </>)} />
        </div>
      );
    case "faqs":
      return (
        <div className="space-y-3">{title}
          <ItemList noun="Question" items={sec.items} blank={{ q: "", a: "" }} onChange={(items) => onChange({ ...sec, items })}
            render={(it, set) => (<>
              <input className="field" placeholder="Question" value={it.q} onChange={(e) => set({ q: e.target.value })} aria-label="Question" />
              <textarea className="field" rows={2} placeholder="Answer" value={it.a} onChange={(e) => set({ a: e.target.value })} aria-label="Answer" />
            </>)} />
        </div>
      );
    case "contact":
      return (
        <div className="space-y-3">{title}
          <div className="grid grid-cols-2 gap-2">
            <Text label="Email" value={sec.email} onChange={(v) => onChange({ ...sec, email: v })} />
            <Text label="Phone" value={sec.phone} onChange={(v) => onChange({ ...sec, phone: v })} />
          </div>
          <Text label="Note (optional)" long value={sec.note} onChange={(v) => onChange({ ...sec, note: v })} />
        </div>
      );
  }
}
