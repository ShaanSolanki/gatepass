import type { FieldDef } from "@/lib/fields";

// Renders one registration field. Used by the public form and by the builder's live preview,
// so what the organizer previews is exactly what registrants get.
export function FieldInput({ field: f, error, preview, defaultValue, accent }: {
  field: FieldDef; error?: string; preview?: boolean; defaultValue?: string | string[]; accent?: string;
}) {
  const name = f.id || f.label;
  const common = { id: `f-${name}`, name, disabled: preview, "aria-invalid": !!error, "aria-describedby": error ? `e-${name}` : undefined };
  const dv = typeof defaultValue === "string" ? defaultValue : undefined;
  const picked = Array.isArray(defaultValue) ? defaultValue : dv ? [dv] : [];
  const isGroup = f.type === "RADIO" || f.type === "CHECKBOX";

  let input: React.ReactNode;
  switch (f.type) {
    case "LONG_TEXT":
      input = <textarea {...common} rows={4} className="field" defaultValue={dv} minLength={f.minLength ?? undefined} maxLength={f.maxLength ?? 2000} />;
      break;
    case "DROPDOWN":
      input = (
        <select {...common} className="field" defaultValue={dv ?? ""}>
          <option value="" disabled>Choose…</option>
          {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
      break;
    case "RADIO":
    case "CHECKBOX":
      input = (
        <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
          {f.options.map((o) => (
            <label key={o} className="inline-flex items-center gap-2">
              <input type={f.type === "RADIO" ? "radio" : "checkbox"} name={name} value={o} disabled={preview} defaultChecked={picked.includes(o)}
                className="h-4 w-4" style={{ accentColor: accent ?? "#151412" }} />
              <span>{o}</span>
            </label>
          ))}
        </div>
      );
      break;
    default: {
      const type = { EMAIL: "email", PHONE: "tel", NUMBER: "number", DATE: "date" }[f.type as string] ?? "text";
      input = (
        <input {...common} type={type} className="field" defaultValue={dv}
          autoComplete={f.systemKey === "name" ? "name" : f.systemKey === "email" ? "email" : f.systemKey === "phone" ? "tel" : undefined}
          minLength={f.minLength ?? undefined} maxLength={f.type === "SHORT_TEXT" ? f.maxLength ?? 200 : undefined}
          min={f.minValue ?? undefined} max={f.maxValue ?? undefined} />
      );
    }
  }

  const Label = isGroup ? "legend" : "label";
  const body = (
    <>
      <Label {...(!isGroup ? { htmlFor: common.id } : {})} className="mb-1.5 block text-[14px] font-medium">
        {f.label || "Untitled field"}
        {f.required ? <span className="text-signal" aria-hidden> *</span> : <span className="ml-1 font-normal text-ink-faint">(optional)</span>}
      </Label>
      {input}
      {error ? <p id={`e-${name}`} className="mt-1 text-[13px] text-signal" role="alert">{error}</p> : null}
    </>
  );
  return isGroup ? <fieldset>{body}</fieldset> : <div>{body}</div>;
}
