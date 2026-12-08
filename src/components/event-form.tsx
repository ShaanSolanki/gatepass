"use client";
import { useActionState, useState } from "react";
import type { ActionState } from "@/app/actions/events";
import { FormRow, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export type EventValues = {
  name: string; description: string; category: string; date: string; startTime: string; endTime: string;
  mode: "OFFLINE" | "ONLINE"; venue: string; onlineUrl: string; organizerName: string; contactEmail: string;
  contactPhone: string; videoUrl: string; slug?: string; bannerUrl?: string | null; logoUrl?: string | null;
};

const CATEGORIES = ["Conference", "Workshop", "Meetup", "Hackathon", "College fest", "Webinar", "Concert", "Sports", "Exhibition"];

const STEPS = [
  { n: "01", t: "Basics", keys: ["name", "category"] },
  { n: "02", t: "When & where", keys: ["date", "startTime", "endTime", "venue", "onlineUrl"] },
  { n: "03", t: "Organizer", keys: ["organizerName", "contactEmail"] },
  { n: "04", t: "Media", keys: ["videoUrl", "banner", "logo"] },
] as const;

function validate(fd: FormData) {
  const v = (k: string) => String(fd.get(k) ?? "").trim();
  const e: Record<string, string> = {};
  if (v("name").length < 3) e.name = "Give the event a name (3+ characters).";
  if (v("category").length < 2) e.category = "Pick or type a category.";
  if (!v("date")) e.date = "Pick a date.";
  if (!v("startTime")) e.startTime = "Use a valid time.";
  if (!v("endTime")) e.endTime = "Use a valid time.";
  if (v("startTime") && v("endTime") && v("endTime") <= v("startTime")) e.endTime = "End time must be after the start time.";
  if (v("mode") === "OFFLINE" && !v("venue")) e.venue = "Add the venue for an in-person event.";
  if (v("onlineUrl") && !/^https?:\/\//.test(v("onlineUrl"))) e.onlineUrl = "Use a full link starting with https://";
  if (v("organizerName").length < 2) e.organizerName = "Who is organizing?";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("contactEmail"))) e.contactEmail = "Enter a valid contact email.";
  if (v("videoUrl") && !/^https?:\/\//.test(v("videoUrl"))) e.videoUrl = "Use a full link starting with https://";
  for (const k of ["banner", "logo"]) {
    const f = fd.get(k) as File | null;
    if (f && f.size > 3 * 1024 * 1024) e[k] = "Images must be 3 MB or smaller.";
  }
  return e;
}

export function EventForm({ action, initial, mode }: { action: (s: ActionState, fd: FormData) => Promise<ActionState>; initial: EventValues; mode: "create" | "edit" }) {
  const [state, formAction] = useActionState(action, undefined);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [where, setWhere] = useState(initial.mode);
  const [banner, setBanner] = useState<string | null>(initial.bannerUrl ?? null);
  const [logo, setLogo] = useState<string | null>(initial.logoUrl ?? null);
  const err = { ...state?.fieldErrors, ...local };
  const stepped = mode === "create";

  // In create mode the form is a 4-step flow. Every input stays mounted (just hidden),
  // so a single submit at the end sends all of them together.
  function goTo(next: number, form: HTMLFormElement) {
    if (next > step) {
      const e = validate(new FormData(form));
      const keys = STEPS[step].keys as readonly string[];
      const mine = Object.fromEntries(Object.entries(e).filter(([k]) => keys.includes(k)));
      setLocal(mine);
      if (Object.keys(mine).length) return;
    }
    setStep(next);
  }
  const show = (i: number) => !stepped || step === i;
  const legend = (t: string) => (stepped ? null : <legend className="label mb-4 w-full border-b border-ink pb-2">{t}</legend>);

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={(ev) => {
        const e = validate(new FormData(ev.currentTarget));
        setLocal(e);
        if (Object.keys(e).length) {
          ev.preventDefault();
          const first = STEPS.findIndex((s) => (s.keys as readonly string[]).some((k) => e[k]));
          if (stepped && first >= 0) setStep(first);
        }
      }}
      className="grid gap-10 lg:grid-cols-12"
    >
      {stepped ? (
        <ol className="lg:col-span-3">
          {STEPS.map((s, i) => (
            <li key={s.n}>
              <button
                type="button"
                onClick={(e) => goTo(i, e.currentTarget.form!)}
                className={`flex w-full items-baseline gap-3 border-b border-rule py-3 text-left ${i === step ? "text-ink" : "text-ink-faint hover:text-ink"}`}
              >
                <span className={`font-mono text-[12px] ${i === step ? "text-signal" : ""}`}>{s.n}</span>
                <span className="font-display text-xl font-bold uppercase [font-stretch:80%]">{s.t}</span>
                {i < step ? <span className="ml-auto font-mono text-[11px] text-go">done</span> : null}
              </button>
            </li>
          ))}
        </ol>
      ) : null}

      <div className={`space-y-8 ${stepped ? "lg:col-span-7" : "lg:col-span-8"}`}>
        {state?.error ? <Notice tone="error">{state.error}</Notice> : null}
        {state?.ok ? <Notice tone="ok">{state.ok}</Notice> : null}

        <fieldset className={show(0) ? "space-y-5" : "hidden"}>
          {legend("Basics")}
          <FormRow label="Event name" htmlFor="name" error={err.name}>
            <input id="name" name="name" className="field text-lg" defaultValue={initial.name} placeholder="TechFest 2027" aria-invalid={!!err.name} />
          </FormRow>
          <FormRow label="Category" htmlFor="category" error={err.category}>
            <input id="category" name="category" list="cats" className="field" defaultValue={initial.category} aria-invalid={!!err.category} />
            <datalist id="cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
          </FormRow>
          <FormRow label="Short description" htmlFor="description" hint="Starting text for the page's About section.">
            <textarea id="description" name="description" rows={5} className="field" defaultValue={initial.description} />
          </FormRow>
          {mode === "edit" ? (
            <FormRow label="Public link" htmlFor="slug" hint="Lowercase letters, numbers and dashes.">
              <div className="flex items-center border border-ink/25 bg-sheet">
                <span className="pl-3 font-mono text-[13px] text-ink-mute">/event/</span>
                <input id="slug" name="slug" className="w-full bg-transparent px-1 py-2 font-mono text-[14px] focus:outline-none" defaultValue={initial.slug} />
              </div>
            </FormRow>
          ) : null}
        </fieldset>

        <fieldset className={show(1) ? "space-y-5" : "hidden"}>
          {legend("When & where")}
          <div className="grid gap-5 sm:grid-cols-3">
            <FormRow label="Date" htmlFor="date" error={err.date}>
              <input id="date" name="date" type="date" className="field" defaultValue={initial.date} aria-invalid={!!err.date} />
            </FormRow>
            <FormRow label="Starts" htmlFor="startTime" error={err.startTime}>
              <input id="startTime" name="startTime" type="time" className="field" defaultValue={initial.startTime} aria-invalid={!!err.startTime} />
            </FormRow>
            <FormRow label="Ends" htmlFor="endTime" error={err.endTime}>
              <input id="endTime" name="endTime" type="time" className="field" defaultValue={initial.endTime} aria-invalid={!!err.endTime} />
            </FormRow>
          </div>
          <div>
            <p className="label mb-1.5">Format</p>
            <div className="inline-flex border border-ink">
              {(["OFFLINE", "ONLINE"] as const).map((m) => (
                <label key={m} className={`cursor-pointer px-4 py-2 font-mono text-[12px] uppercase tracking-[0.08em] ${where === m ? "bg-ink text-paper" : "hover:bg-sheet"}`}>
                  <input type="radio" name="mode" value={m} checked={where === m} onChange={() => setWhere(m)} className="sr-only" />
                  {m === "OFFLINE" ? "In person" : "Online"}
                </label>
              ))}
            </div>
          </div>
          <FormRow label={where === "OFFLINE" ? "Venue / address" : "Venue (optional)"} htmlFor="venue" error={err.venue}>
            <input id="venue" name="venue" className="field" defaultValue={initial.venue} aria-invalid={!!err.venue} />
          </FormRow>
          {where === "ONLINE" ? (
            <FormRow label="Meeting link (optional)" htmlFor="onlineUrl" error={err.onlineUrl} hint="Sent only in the confirmation email, never shown on the public page.">
              <input id="onlineUrl" name="onlineUrl" className="field" defaultValue={initial.onlineUrl} aria-invalid={!!err.onlineUrl} />
            </FormRow>
          ) : (
            <input type="hidden" name="onlineUrl" value="" />
          )}
        </fieldset>

        <fieldset className={show(2) ? "space-y-5" : "hidden"}>
          {legend("Organizer")}
          <FormRow label="Organizer name" htmlFor="organizerName" error={err.organizerName}>
            <input id="organizerName" name="organizerName" className="field" defaultValue={initial.organizerName} aria-invalid={!!err.organizerName} />
          </FormRow>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormRow label="Contact email" htmlFor="contactEmail" error={err.contactEmail}>
              <input id="contactEmail" name="contactEmail" type="email" className="field" defaultValue={initial.contactEmail} aria-invalid={!!err.contactEmail} />
            </FormRow>
            <FormRow label="Contact phone (optional)" htmlFor="contactPhone">
              <input id="contactPhone" name="contactPhone" type="tel" className="field" defaultValue={initial.contactPhone} />
            </FormRow>
          </div>
        </fieldset>

        <fieldset className={show(3) ? "space-y-5" : "hidden"}>
          {legend("Media")}
          <FormRow label="Banner" htmlFor="banner" error={err.banner} hint="Wide image, around 1600×700. Up to 3 MB.">
            <div className="space-y-2">
              <div className="aspect-[16/7] w-full border border-dashed border-ink/40 bg-sheet">
                {banner ? <img src={banner} alt="" className="h-full w-full object-cover" /> : <div className="label grid h-full place-items-center">No banner yet</div>}
              </div>
              <input id="banner" name="banner" type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="text-[13px]"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) setBanner(URL.createObjectURL(f)); }} />
            </div>
          </FormRow>
          <FormRow label="Event logo" htmlFor="logo" error={err.logo} hint="Square works best. Defaults to your organization's logo.">
            <div className="flex items-center gap-4">
              <div className="grid h-16 w-16 place-items-center border border-dashed border-ink/40 bg-sheet">
                {logo ? <img src={logo} alt="" className="h-full w-full object-contain" /> : <span className="label">Logo</span>}
              </div>
              <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="text-[13px]"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) setLogo(URL.createObjectURL(f)); }} />
            </div>
          </FormRow>
          <FormRow label="Promo video link (optional)" htmlFor="videoUrl" error={err.videoUrl} hint="YouTube or Vimeo link, shown on the page as a button.">
            <input id="videoUrl" name="videoUrl" className="field" defaultValue={initial.videoUrl} aria-invalid={!!err.videoUrl} />
          </FormRow>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3 border-t border-ink pt-5">
          {stepped && step > 0 ? <button type="button" className="btn-ghost" onClick={() => setStep(step - 1)}>Back</button> : null}
          {stepped && step < STEPS.length - 1 ? (
            <button type="button" className="btn-primary" onClick={(e) => goTo(step + 1, e.currentTarget.form!)}>Next: {STEPS[step + 1].t}</button>
          ) : (
            <Submit pending={mode === "create" ? "Creating…" : "Saving…"}>{mode === "create" ? "Create draft event" : "Save details"}</Submit>
          )}
          {stepped ? <span className="ml-auto font-mono text-[11px] text-ink-mute">Saved as a draft. Nothing is public yet.</span> : null}
        </div>
      </div>
    </form>
  );
}
