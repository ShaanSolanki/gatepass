"use client";
import { useActionState, useState } from "react";
import { register, type RegisterState } from "@/app/actions/register";
import { validateAnswers, type FieldDef, type RawAnswers } from "@/lib/fields";
import { FieldInput } from "@/components/field-input";

export type PublicTicket = { id: string; name: string; description: string; left: number };

export function RegisterForm({ slug, fields, tickets, open, closedText, accent, preview }: {
  slug: string; fields: FieldDef[]; tickets: PublicTicket[]; open: boolean; closedText?: string; accent: string; preview?: boolean;
}) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(register.bind(null, slug), undefined);
  const [local, setLocal] = useState<Record<string, string>>({});
  const firstOpen = tickets.find((t) => t.left > 0)?.id ?? "";
  const [ticket, setTicket] = useState(state?.ticketId ?? firstOpen);
  const errors = { ...state?.errors, ...local };
  const values = state?.values ?? {};

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (preview) { e.preventDefault(); return; }
    const fd = new FormData(e.currentTarget);
    const raw: RawAnswers = {};
    for (const f of fields) raw[f.id] = f.type === "CHECKBOX" ? fd.getAll(f.id).map(String) : String(fd.get(f.id) ?? "");
    const r = validateAnswers(fields, raw);
    if (!fd.get("ticketId")) r.errors.ticketId = "Choose a ticket.";
    setLocal(r.errors);
    if (Object.keys(r.errors).length) {
      e.preventDefault();
      const first = Object.keys(r.errors)[0];
      document.getElementById(first === "ticketId" ? "tickets" : `f-${first}`)?.focus();
    }
  }

  return (
    <div className="border-2 p-5 sm:p-7 [&_.field]:border-[color:var(--line)] [&_.field]:bg-[color:var(--bg)] [&_.field]:text-[color:var(--fg)]" style={{ borderColor: "var(--fg)", background: "var(--card)" }}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-3xl font-extrabold uppercase leading-none tracking-tight [font-stretch:70%]">Register</h2>
        <span className="font-mono text-[11px] uppercase tracking-[0.1em]" style={{ color: "var(--mute)" }}>Free</span>
      </div>

      {!open ? (
        <p className="mt-6 border-l-4 py-2 pl-3 text-lg font-medium" style={{ borderColor: accent }}>{closedText}</p>
      ) : (
        <form action={action} onSubmit={onSubmit} noValidate className="mt-6 space-y-6">
          {state?.error ? <p role="alert" className="border-l-4 border-signal bg-signal/10 px-3 py-2 text-[14px] text-signal">{state.error}</p> : null}

          <fieldset id="tickets" tabIndex={-1}>
            <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.1em]" style={{ color: "var(--mute)" }}>Ticket</legend>
            <div className="space-y-2">
              {tickets.map((t) => {
                const sold = t.left <= 0;
                const on = ticket === t.id;
                return (
                  <label key={t.id} className={`flex cursor-pointer items-center gap-3 border px-3 py-3 ${sold ? "cursor-not-allowed opacity-50" : ""}`}
                    style={{ borderColor: on ? accent : "var(--line)", boxShadow: on ? `inset 4px 0 0 ${accent}` : undefined }}>
                    <input type="radio" name="ticketId" value={t.id} checked={on} disabled={sold || preview} onChange={() => setTicket(t.id)} className="sr-only" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t.name}</span>
                      {t.description ? <span className="block text-[13px]" style={{ color: "var(--mute)" }}>{t.description}</span> : null}
                    </span>
                    <span className="shrink-0 text-right font-mono text-[12px] tabular-nums">
                      {sold ? "Sold out" : <>{t.left}<span style={{ color: "var(--mute)" }}> left</span></>}
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.ticketId ? <p className="mt-1 text-[13px] text-signal" role="alert">{errors.ticketId}</p> : null}
          </fieldset>

          <div className="space-y-5 text-ink [&_label]:text-[color:var(--fg)] [&_legend]:text-[color:var(--fg)]">
            {fields.map((f) => <FieldInput key={f.id} field={f} error={errors[f.id]} defaultValue={values[f.id]} accent={accent} />)}
          </div>

          <button type="submit" disabled={pending || preview} className="w-full border px-5 py-3 font-mono text-[13px] uppercase tracking-[0.1em] text-white disabled:opacity-60"
            style={{ background: accent, borderColor: accent }}>
            {preview ? "Register (disabled in preview)" : pending ? "Registering…" : "Complete registration"}
          </button>
        </form>
      )}
    </div>
  );
}
