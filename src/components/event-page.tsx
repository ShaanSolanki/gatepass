import type { ReactNode } from "react";
import type { PageConfig, Section } from "@/lib/page";
import { fmtDate, fmtTime } from "@/lib/format";

// Renders an event's public landing page from its PageConfig.
// The same component powers the public URL, the organizer's preview, and the
// live preview inside the page builder, so all three always match.

export type PageEvent = {
  name: string; category: string; date: Date | string; startTime: string; endTime: string;
  mode: "ONLINE" | "OFFLINE"; venue: string; organizerName: string; bannerUrl: string | null; logoUrl: string | null; videoUrl: string | null;
};

const SURFACE = {
  paper: { bg: "#F2EFE8", fg: "#151412", mute: "#6E6A62", line: "#D9D4C9", card: "#FBFAF7" },
  white: { bg: "#FFFFFF", fg: "#111111", mute: "#666666", line: "#E4E4E4", card: "#F7F7F5" },
  night: { bg: "#121212", fg: "#F2EFE8", mute: "#A39E94", line: "#2E2C29", card: "#1B1A18" },
};

const HEAD_FONT = {
  grotesk: "font-display font-extrabold uppercase tracking-tight [font-stretch:70%]",
  serif: "font-serif font-semibold",
  mono: "font-mono font-medium uppercase tracking-[0.02em]",
};

export function EventPage({ event, page, ticketsSlot, formSlot, banner }: {
  event: PageEvent; page: PageConfig; ticketsSlot?: ReactNode; formSlot?: ReactNode; banner?: ReactNode;
}) {
  const s = SURFACE[page.theme.surface];
  const accent = page.theme.accent;
  const H = HEAD_FONT[page.theme.type];
  const vars = { "--bg": s.bg, "--fg": s.fg, "--mute": s.mute, "--line": s.line, "--card": s.card, "--accent": accent } as React.CSSProperties;
  const sections = page.sections.filter((x) => !x.hidden);
  const when = `${fmtDate(event.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`;
  const time = `${fmtTime(event.startTime)} – ${fmtTime(event.endTime)}`;
  const where = event.mode === "ONLINE" ? "Online" : event.venue;

  const facts = (
    <dl className="grid grid-cols-1 border-y sm:grid-cols-3" style={{ borderColor: s.fg }}>
      {[["Date", when], ["Time", time], ["Where", where]].map(([k, v], i) => (
        <div key={k} className={`py-3 sm:px-4 ${i ? "border-t sm:border-l sm:border-t-0" : "sm:pl-0"}`} style={{ borderColor: s.line }}>
          <dt className="font-mono text-[11px] uppercase tracking-[0.1em]" style={{ color: s.mute }}>{k}</dt>
          <dd className="mt-0.5 font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );

  const highlights = page.highlights.filter(Boolean).length ? (
    <ul className="flex flex-wrap gap-2">
      {page.highlights.filter(Boolean).map((h, i) => (
        <li key={i} className="border px-2.5 py-1 font-mono text-[12px] uppercase tracking-[0.06em]" style={{ borderColor: s.fg }}>{h}</li>
      ))}
    </ul>
  ) : null;

  const body = sections.map((sec) => <SectionBlock key={sec.id} sec={sec} H={H} s={s} accent={accent} template={page.template} />);

  const registerBlock = (
    <div id="register" className="scroll-mt-6">
      {ticketsSlot}
      {formSlot}
    </div>
  );

  return (
    <div style={{ ...vars, background: s.bg, color: s.fg }} className="min-h-full">
      {banner}
      {page.template === "poster" ? (
        <>
          <header className="relative">
            {event.bannerUrl ? (
              <div className="relative aspect-[16/7] max-h-[70vh] w-full overflow-hidden">
                <img src={event.bannerUrl} alt="" className="h-full w-full object-cover" />
              </div>
            ) : (
              <div className="h-3" style={{ background: accent }} />
            )}
            <div className="mx-auto max-w-6xl px-5 pb-10 pt-8 sm:px-8">
              <div className="flex items-center gap-3">
                {event.logoUrl ? <img src={event.logoUrl} alt="" className="h-10 w-10 object-contain" /> : null}
                <span className="font-mono text-[12px] uppercase tracking-[0.1em]" style={{ color: accent }}>{event.category} · by {event.organizerName}</span>
              </div>
              <h1 className={`mt-4 text-[clamp(2.75rem,9vw,7rem)] leading-[0.88] ${H}`}>{page.headline || event.name}</h1>
              {page.tagline ? <p className="mt-5 max-w-2xl text-xl" style={{ color: s.mute }}>{page.tagline}</p> : null}
              <div className="mt-8">{facts}</div>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <a href="#register" className="inline-block border px-5 py-3 font-mono text-[13px] uppercase tracking-[0.08em] text-white" style={{ background: accent, borderColor: accent }}>Register</a>
                {event.videoUrl ? <a href={event.videoUrl} target="_blank" rel="noreferrer" className="font-mono text-[13px] uppercase tracking-[0.08em] underline underline-offset-4">Watch the promo ↗</a> : null}
                {highlights}
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-6xl space-y-16 px-5 pb-20 sm:px-8">
            {body}
            {registerBlock}
          </main>
        </>
      ) : (
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-12">
          <header className="lg:col-span-12">
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: s.fg }}>
              <span className="font-mono text-[12px] uppercase tracking-[0.1em]">{event.organizerName} presents</span>
              {event.logoUrl ? <img src={event.logoUrl} alt="" className="h-9 w-9 object-contain" /> : null}
            </div>
            <div className="grid gap-8 pt-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="font-mono text-[12px] uppercase tracking-[0.1em]" style={{ color: accent }}>{event.category}</p>
                <h1 className={`mt-3 text-[clamp(2.5rem,6vw,4.75rem)] leading-[0.95] ${H}`}>{page.headline || event.name}</h1>
                {page.tagline ? <p className="mt-4 max-w-xl text-lg" style={{ color: s.mute }}>{page.tagline}</p> : null}
                <div className="mt-6">{highlights}</div>
              </div>
              <div className="lg:col-span-5">
                {event.bannerUrl ? <img src={event.bannerUrl} alt="" className="aspect-[4/3] w-full border object-cover" style={{ borderColor: s.fg }} /> : (
                  <div className="aspect-[4/3] w-full" style={{ background: accent }} />
                )}
              </div>
            </div>
            <div className="mt-8">{facts}</div>
          </header>
          <main className="space-y-14 lg:col-span-7">{body}</main>
          <aside className="lg:col-span-5">
            <div className="lg:sticky lg:top-6">{registerBlock}</div>
          </aside>
        </div>
      )}
      <footer className="border-t py-6 text-center font-mono text-[11px] uppercase tracking-[0.1em]" style={{ borderColor: s.line, color: s.mute }}>
        Registration by Gatepass
      </footer>
    </div>
  );
}

type Surf = (typeof SURFACE)[keyof typeof SURFACE];

function SectionBlock({ sec, H, s, accent, template }: { sec: Section; H: string; s: Surf; accent: string; template: string }) {
  const title = (
    <div className="mb-6 flex items-baseline gap-4 border-b pb-3" style={{ borderColor: s.fg }}>
      <h2 className={`text-[clamp(1.75rem,4vw,2.75rem)] leading-none ${H}`}>{sec.title}</h2>
      <span className="h-2 w-2 shrink-0" style={{ background: accent }} aria-hidden />
    </div>
  );
  const wide = template === "poster";

  switch (sec.type) {
    case "about":
      if (!sec.body) return null;
      return (
        <section>{title}
          <div className={`whitespace-pre-line text-[17px] leading-relaxed ${wide ? "max-w-3xl" : ""}`}>{sec.body}</div>
        </section>
      );
    case "schedule": {
      const items = sec.items.filter((i) => i.title);
      if (!items.length) return null;
      return (
        <section>{title}
          <ol>
            {items.map((it, i) => (
              <li key={i} className="grid grid-cols-[6rem_1fr] gap-4 border-b py-4" style={{ borderColor: s.line }}>
                <span className="font-mono text-[14px] tabular-nums" style={{ color: accent }}>{it.time}</span>
                <div>
                  <p className="text-lg font-semibold">{it.title}</p>
                  {it.detail ? <p className="mt-1" style={{ color: s.mute }}>{it.detail}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      );
    }
    case "speakers": {
      const items = sec.items.filter((i) => i.name);
      if (!items.length) return null;
      return (
        <section>{title}
          <ul className={`grid gap-x-6 gap-y-8 ${wide ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2"}`}>
            {items.map((p, i) => (
              <li key={i}>
                <div className="aspect-square w-full overflow-hidden border" style={{ borderColor: s.fg, background: s.card }}>
                  {p.photo ? <img src={p.photo} alt={p.name} className="h-full w-full object-cover grayscale" /> : (
                    <div className={`grid h-full place-items-center text-6xl ${H}`} style={{ color: s.line }}>{p.name.slice(0, 1)}</div>
                  )}
                </div>
                <p className="mt-3 text-lg font-semibold leading-tight">{p.name}</p>
                {p.role ? <p className="font-mono text-[12px] uppercase tracking-[0.06em]" style={{ color: accent }}>{p.role}</p> : null}
                {p.bio ? <p className="mt-2 text-[14px]" style={{ color: s.mute }}>{p.bio}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      );
    }
    case "sponsors": {
      const items = sec.items.filter((i) => i.name || i.logo);
      if (!items.length) return null;
      return (
        <section>{title}
          <ul className="grid grid-cols-2 border-l border-t sm:grid-cols-4" style={{ borderColor: s.line }}>
            {items.map((sp, i) => {
              const inner = (
                <>
                  {sp.logo ? <img src={sp.logo} alt={sp.name} className="h-12 w-full object-contain" /> : <span className="text-lg font-semibold">{sp.name}</span>}
                  {sp.tier ? <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: s.mute }}>{sp.tier}</span> : null}
                </>
              );
              return (
                <li key={i} className="border-b border-r p-5 text-center" style={{ borderColor: s.line }}>
                  {sp.link ? <a href={sp.link} target="_blank" rel="noreferrer">{inner}</a> : inner}
                </li>
              );
            })}
          </ul>
        </section>
      );
    }
    case "venue":
      if (!sec.address && !sec.notes) return null;
      return (
        <section>{title}
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="whitespace-pre-line text-lg">{sec.address}</p>
              {sec.mapLink ? <a href={sec.mapLink} target="_blank" rel="noreferrer" className="mt-3 inline-block font-mono text-[13px] uppercase tracking-[0.06em] underline underline-offset-4">Open in maps ↗</a> : null}
            </div>
            {sec.notes ? <p className="whitespace-pre-line" style={{ color: s.mute }}>{sec.notes}</p> : null}
          </div>
        </section>
      );
    case "gallery": {
      const imgs = sec.images.filter((i) => i.src);
      if (!imgs.length) return null;
      return (
        <section>{title}
          <ul className={`grid gap-3 ${wide ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {imgs.map((im, i) => (
              <li key={i} className={i === 0 && wide ? "sm:col-span-2 sm:row-span-2" : ""}>
                <img src={im.src} alt={im.caption} className="h-full w-full border object-cover" style={{ borderColor: s.fg }} />
                {im.caption ? <p className="mt-1 font-mono text-[11px]" style={{ color: s.mute }}>{im.caption}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      );
    }
    case "faqs": {
      const items = sec.items.filter((i) => i.q);
      if (!items.length) return null;
      return (
        <section>{title}
          <div>
            {items.map((f, i) => (
              <details key={i} className="group border-b py-4" style={{ borderColor: s.line }}>
                <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4 text-lg font-semibold">
                  {f.q}<span className="font-mono text-xl transition-transform group-open:rotate-45" style={{ color: accent }}>+</span>
                </summary>
                <p className="mt-2 whitespace-pre-line" style={{ color: s.mute }}>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      );
    }
    case "contact":
      if (!sec.email && !sec.phone && !sec.note) return null;
      return (
        <section>{title}
          <div className="flex flex-wrap gap-x-10 gap-y-3 text-lg">
            {sec.email ? <a href={`mailto:${sec.email}`} className="underline decoration-2 underline-offset-4" style={{ textDecorationColor: accent }}>{sec.email}</a> : null}
            {sec.phone ? <a href={`tel:${sec.phone.replace(/\s/g, "")}`} className="font-mono">{sec.phone}</a> : null}
          </div>
          {sec.note ? <p className="mt-3" style={{ color: s.mute }}>{sec.note}</p> : null}
        </section>
      );
  }
}
