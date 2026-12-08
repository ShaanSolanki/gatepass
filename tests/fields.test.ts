import { describe, expect, it } from "vitest";
import { validateAnswers, type FieldDef } from "@/lib/fields";

const field = (p: Partial<FieldDef>): FieldDef => ({
  id: p.id ?? "f1", label: p.label ?? "Field", type: p.type ?? "SHORT_TEXT", required: p.required ?? false,
  options: p.options ?? [], minLength: p.minLength ?? null, maxLength: p.maxLength ?? null,
  minValue: p.minValue ?? null, maxValue: p.maxValue ?? null, systemKey: p.systemKey ?? null,
});

describe("validateAnswers", () => {
  it("flags missing required fields and lets optional ones be empty", () => {
    const r = validateAnswers([field({ id: "a", required: true }), field({ id: "b" })], { a: "  ", b: "" });
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual({ a: "This field is required." });
  });

  it("checks email and phone formats", () => {
    const fs = [field({ id: "e", type: "EMAIL" }), field({ id: "p", type: "PHONE" })];
    expect(validateAnswers(fs, { e: "asha@", p: "12" }).errors).toEqual({ e: "Enter a valid email address.", p: "Enter a valid phone number." });
    expect(validateAnswers(fs, { e: "asha@example.com", p: "+91 98220 12345" }).ok).toBe(true);
  });

  it("only accepts listed options, so a tampered request cannot store anything else", () => {
    const f = field({ id: "d", type: "DROPDOWN", options: ["Red", "Blue"] });
    expect(validateAnswers([f], { d: "Green" }).errors.d).toBe("Pick one of the options.");
    const c = field({ id: "c", type: "CHECKBOX", options: ["A", "B"], required: true });
    const r = validateAnswers([c], { c: ["A", "Z"] });
    expect(r.ok).toBe(true);
    expect(r.answers[0].value).toEqual(["A"]);
    expect(validateAnswers([c], { c: ["Z"] }).errors.c).toBe("Pick at least one option.");
  });

  it("applies custom min/max rules", () => {
    const n = field({ id: "n", type: "NUMBER", minValue: 16, maxValue: 60 });
    expect(validateAnswers([n], { n: "12" }).errors.n).toBe("Must be at least 16.");
    expect(validateAnswers([n], { n: "abc" }).errors.n).toBe("Enter a number.");
    const t = field({ id: "t", minLength: 3, maxLength: 5 });
    expect(validateAnswers([t], { t: "ab" }).errors.t).toBe("Use at least 3 characters.");
    expect(validateAnswers([t], { t: "abcdef" }).errors.t).toBe("Use at most 5 characters.");
  });

  it("keeps the label with each answer, so records survive a field being renamed or deleted", () => {
    const r = validateAnswers([field({ id: "x", label: "College" })], { x: "Sipna" });
    expect(r.answers).toEqual([{ fieldId: "x", label: "College", type: "SHORT_TEXT", value: "Sipna" }]);
  });
});
