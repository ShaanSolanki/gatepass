"use client";
import { useState, useTransition } from "react";
import { saveForm } from "@/app/actions/events";
import { FIELD_LABEL, FIELD_TYPES, HAS_LENGTH, HAS_OPTIONS, type FieldDef, type FieldTypeName } from "@/lib/fields";
import { Notice } from "@/components/ui";
import { FieldInput } from "@/components/field-input";

type F = FieldDef & { key: string };

// Ready-made fields from the brief, one click to add.
const PRESETS: { label: string; type: FieldTypeName; options?: string[] }[] = [
  { label: "College / University", type: "SHORT_TEXT" },
  { label: "Course / Branch", type: "SHORT_TEXT" },
  { label: "Year of study", type: "DROPDOWN", options: ["1st year", "2nd year", "3rd year", "4th year", "Graduated"] },
  { label: "Company", type: "SHORT_TEXT" },
  { label: "Designation", type: "SHORT_TEXT" },
  { label: "Age", type: "NUMBER" },
  { label: "Gender", type: "RADIO", options: ["Female", "Male", "Non-binary", "Prefer not to say"] },
  { label: "Address", type: "LONG_TEXT" },
];

let n = 0;
const newKey = () => `f${Date.now()}${n++}`;
const blank = (type: FieldTypeName, label = ""): F => ({
  key: newKey(), id: "", label, type, required: false, systemKey: null,
  options: HAS_OPTIONS.has(type) ? ["Option 1", "Option 2"] : [],
  minLength: null, maxLength: null, minValue: null, maxValue: null,
});

export function FormBuilder({ eventId, initial, hasRegistrations }: { eventId: string; initial: FieldDef[]; hasRegistrations: boolean }) {
  const [fields, setFields] = useState<F[]>(initial.map((f) => ({ ...f, key: f.id })));
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, start] = useTransition();
  const [dirty, setDirty] = useState(false);

  const patch = (k: string, p: Partial<F>) => { setDirty(true); setFields((fs) => fs.map((f) => (f.key === k ? { ...f, ...p } : f))); };
  const move = (i: number, d: -1 | 1) => { setDirty(true); setFields((fs) => { const c = [...fs]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c; }); };
  const add = (f: F) => { setDirty(true); setFields((fs) => [...fs, f]); setOpen(f.key); };

  function save() {
    for (const f of fields) {
      if (!f.label.trim()) return setMsg({ tone: "error", text: "Every field needs a label." });
      if (HAS_OPTIONS.has(f.type) && f.options.filter((o) => o.trim()).length < 2) return setMsg({ tone: "error", text: `"${f.label}" needs at least two options.` });
    }
    start(async () => {
      // Send only what the server stores: drop the client-only `key`, and leave id empty for new fields.
      const payload = fields.map((f) => ({
        id: f.id || undefined, label: f.label, type: f.type, required: f.required, systemKey: f.systemKey,
        options: f.options.map((o) => o.trim()).filter(Boolean),
        minLength: f.minLength, maxLength: f.maxLength, minValue: f.minValue, maxValue: f.maxValue,
      }));
      const r = await saveForm(eventId, JSON.stringify(payload));
      if (r?.error) return setMsg({ tone: "error", text: r.error });
      if (Array.isArray(r?.data)) setFields((r.data as FieldDef[]).map((f) => ({ ...f, key: f.id })));
      setDirty(false);
      setMsg({ tone: "ok", text: r?.ok ?? "Saved." });
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <section className="lg:col-span-7">
        <div className="flex items-end justify-between border-b border-ink pb-2">
          <h2 className="label">Fields · {fields.length}</h2>
          <span className="font-mono text-[11px] text-ink-mute">{dirty ? "Unsaved changes" : "All saved"}</span>
        </div>
        {hasRegistrations ? (
          <p className="mt-3 text-[13px] text-hold">
            People have already registered. Changing the form does not touch their saved answers; removed fields still show up in their records and the CSV.
          </p>
        ) : null}

        <ol className="mt-4 space-y-2">
          {fields.map((f, i) => {
            const isOpen = open === f.key;
            return (
              <li key={f.key} className={`border ${isOpen ? "border-ink" : "border-rule"} bg-sheet`}>
                <div className="flex items-center gap-3 px-3 py-2.5">
                  <span className="w-6 font-mono text-[11px] text-ink-faint">{String(i + 1).padStart(2, "0")}</span>
                  <button type="button" onClick={() => setOpen(isOpen ? null : f.key)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate font-medium">{f.label || <em className="text-ink-faint">Untitled field</em>}{f.required ? <span className="text-signal"> *</span> : null}</span>
                    <span className="font-mono text-[11px] uppercase text-ink-mute">{FIELD_LABEL[f.type]}{f.systemKey ? " · built in" : ""}</span>
                  </button>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" className="btn-ghost btn-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${f.label} up`}>↑</button>
                    <button type="button" className="btn-ghost btn-sm" disabled={i === fields.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${f.label} down`}>↓</button>
                    <button type="button" className="btn-danger btn-sm" disabled={!!f.systemKey} title={f.systemKey ? "Built-in field" : undefined}
                      onClick={() => { setDirty(true); setFields((fs) => fs.filter((x) => x.key !== f.key)); }} aria-label={`Remove ${f.label}`}>✕</button>
                  </div>
                </div>

                {isOpen ? (
                  <div className="grid gap-4 border-t border-rule px-3 py-4 sm:grid-cols-2">
                    <label className="space-y-1 sm:col-span-2">
                      <span className="label block">Label</span>
                      <input className="field" value={f.label} onChange={(e) => patch(f.key, { label: e.target.value })} />
                    </label>
                    <label className="space-y-1">
                      <span className="label block">Type</span>
                      <select className="field" value={f.type} disabled={!!f.systemKey}
                        onChange={(e) => {
                          const t = e.target.value as FieldTypeName;
                          patch(f.key, { type: t, options: HAS_OPTIONS.has(t) ? (f.options.length ? f.options : ["Option 1", "Option 2"]) : [] });
                        }}>
                        {FIELD_TYPES.map((t) => <option key={t} value={t}>{FIELD_LABEL[t]}</option>)}
                      </select>
                    </label>
                    <label className="flex items-center gap-2 self-end pb-2">
                      <input type="checkbox" className="h-4 w-4 accent-[#151412]" checked={f.required}
                        disabled={f.systemKey === "name" || f.systemKey === "email"}
                        onChange={(e) => patch(f.key, { required: e.target.checked })} />
                      <span>Required</span>
                    </label>

                    {HAS_OPTIONS.has(f.type) ? (
                      <div className="space-y-2 sm:col-span-2">
                        <span className="label block">Options</span>
                        {f.options.map((o, oi) => (
                          <div key={oi} className="flex gap-2">
                            <input className="field" value={o} aria-label={`Option ${oi + 1}`}
                              onChange={(e) => patch(f.key, { options: f.options.map((x, xi) => (xi === oi ? e.target.value : x)) })} />
                            <button type="button" className="btn-ghost btn-sm" disabled={f.options.length <= 2}
                              onClick={() => patch(f.key, { options: f.options.filter((_, xi) => xi !== oi) })}>✕</button>
                          </div>
                        ))}
                        <button type="button" className="btn-ghost btn-sm" onClick={() => patch(f.key, { options: [...f.options, `Option ${f.options.length + 1}`] })}>+ Option</button>
                      </div>
                    ) : null}

                    {HAS_LENGTH.has(f.type) ? (
                      <>
                        <NumberRule label="Min length" value={f.minLength} onChange={(v) => patch(f.key, { minLength: v })} />
                        <NumberRule label="Max length" value={f.maxLength} onChange={(v) => patch(f.key, { maxLength: v })} />
                      </>
                    ) : null}
                    {f.type === "NUMBER" ? (
                      <>
                        <NumberRule label="Min value" value={f.minValue} onChange={(v) => patch(f.key, { minValue: v })} />
                        <NumberRule label="Max value" value={f.maxValue} onChange={(v) => patch(f.key, { maxValue: v })} />
                      </>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 space-y-3 border-t border-ink pt-4">
          <p className="label">Add a field</p>
          <div className="flex flex-wrap gap-2">
            {FIELD_TYPES.map((t) => (
              <button key={t} type="button" className="btn-ghost btn-sm" onClick={() => add(blank(t, FIELD_LABEL[t]))}>+ {FIELD_LABEL[t]}</button>
            ))}
          </div>
          <p className="label pt-2">Common questions</p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.filter((p) => !fields.some((f) => f.label === p.label)).map((p) => (
              <button key={p.label} type="button" className="border border-dashed border-ink/50 px-2.5 py-1 text-[13px] hover:border-ink hover:bg-paper"
                onClick={() => add({ ...blank(p.type, p.label), options: p.options ?? [] })}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <aside className="lg:col-span-5">
        <div className="lg:sticky lg:top-6">
          <h2 className="label border-b border-ink pb-2">How registrants see it</h2>
          <div className="mt-4 space-y-4 border border-ink bg-sheet p-5">
            {fields.map((f) => <FieldInput key={f.key} field={f} preview />)}
            <div className="pt-2"><span className="btn-primary pointer-events-none">Register</span></div>
          </div>
          <div className="mt-4 space-y-3">
            {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
            <button type="button" className="btn-primary w-full" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save form"}</button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function NumberRule({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <label className="space-y-1">
      <span className="label block">{label} <span className="normal-case">(optional)</span></span>
      <input type="number" className="field font-mono" value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />
    </label>
  );
}
