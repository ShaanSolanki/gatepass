// Field types for the registration form builder, and the one validator used on
// both sides: the public form runs it in the browser for instant feedback, and the
// server action runs it again before saving. The browser copy is a convenience,
// the server copy is the one that counts.

export const FIELD_TYPES = ["SHORT_TEXT", "LONG_TEXT", "EMAIL", "PHONE", "NUMBER", "DROPDOWN", "RADIO", "CHECKBOX", "DATE"] as const;
export type FieldTypeName = (typeof FIELD_TYPES)[number];

export const FIELD_LABEL: Record<FieldTypeName, string> = {
  SHORT_TEXT: "Short text",
  LONG_TEXT: "Long text",
  EMAIL: "Email",
  PHONE: "Phone",
  NUMBER: "Number",
  DROPDOWN: "Dropdown",
  RADIO: "Single choice",
  CHECKBOX: "Checkboxes",
  DATE: "Date",
};

export const HAS_OPTIONS = new Set<FieldTypeName>(["DROPDOWN", "RADIO", "CHECKBOX"]);
export const HAS_LENGTH = new Set<FieldTypeName>(["SHORT_TEXT", "LONG_TEXT"]);

export type FieldDef = {
  id: string;
  label: string;
  type: FieldTypeName;
  required: boolean;
  options: string[];
  minLength: number | null;
  maxLength: number | null;
  minValue: number | null;
  maxValue: number | null;
  systemKey: string | null;
};

export type RawAnswers = Record<string, string | string[] | undefined>;
export type Answer = { fieldId: string; label: string; type: FieldTypeName; value: string | string[] };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Accepts Indian 10-digit numbers with optional +91/0 prefix, and other international numbers of 8-15 digits.
const PHONE_RE = /^\+?[0-9][0-9\s-]{6,17}[0-9]$/;

export function validateAnswers(fields: FieldDef[], raw: RawAnswers) {
  const errors: Record<string, string> = {};
  const answers: Answer[] = [];

  for (const f of fields) {
    const v = raw[f.id];
    if (f.type === "CHECKBOX") {
      const picked = (Array.isArray(v) ? v : v ? [v] : []).filter((x) => f.options.includes(x));
      if (f.required && picked.length === 0) errors[f.id] = "Pick at least one option.";
      answers.push({ fieldId: f.id, label: f.label, type: f.type, value: picked });
      continue;
    }

    const s = (Array.isArray(v) ? v[0] : v ?? "").trim();
    if (!s) {
      if (f.required) errors[f.id] = "This field is required.";
      answers.push({ fieldId: f.id, label: f.label, type: f.type, value: "" });
      continue;
    }

    let err = "";
    switch (f.type) {
      case "EMAIL":
        if (!EMAIL_RE.test(s) || s.length > 200) err = "Enter a valid email address.";
        break;
      case "PHONE":
        if (!PHONE_RE.test(s) || s.replace(/\D/g, "").length < 8) err = "Enter a valid phone number.";
        break;
      case "NUMBER": {
        const n = Number(s);
        if (!Number.isFinite(n)) err = "Enter a number.";
        else if (f.minValue != null && n < f.minValue) err = `Must be at least ${f.minValue}.`;
        else if (f.maxValue != null && n > f.maxValue) err = `Must be at most ${f.maxValue}.`;
        break;
      }
      case "DATE":
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) err = "Enter a valid date.";
        break;
      case "DROPDOWN":
      case "RADIO":
        if (!f.options.includes(s)) err = "Pick one of the options.";
        break;
      default: {
        const max = f.maxLength ?? (f.type === "LONG_TEXT" ? 2000 : 200);
        if (f.minLength != null && s.length < f.minLength) err = `Use at least ${f.minLength} characters.`;
        else if (s.length > max) err = `Use at most ${max} characters.`;
      }
    }
    if (err) errors[f.id] = err;
    answers.push({ fieldId: f.id, label: f.label, type: f.type, value: s });
  }

  return { ok: Object.keys(errors).length === 0, errors, answers };
}

export function answerText(a: Answer) {
  return Array.isArray(a.value) ? a.value.join(", ") : a.value;
}

/** The three fields every form starts with. They can be relabelled but not deleted,
 *  because the confirmation email and the participant search depend on them. */
export const SYSTEM_FIELDS = [
  { systemKey: "name", label: "Full name", type: "SHORT_TEXT" as const, required: true },
  { systemKey: "email", label: "Email", type: "EMAIL" as const, required: true },
  { systemKey: "phone", label: "Phone", type: "PHONE" as const, required: false },
];
