"use client";
import { useActionState, useState } from "react";
import { signup } from "@/app/actions/auth";
import { FormRow } from "@/components/ui";
import { Submit } from "@/components/submit";

// Browser-side checks mirror the server's zod schema; the server still re-checks everything.
function check(fd: FormData) {
  const e: Record<string, string> = {};
  const v = (k: string) => String(fd.get(k) ?? "").trim();
  if (v("name").length < 2) e.name = "Enter your organization's name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) e.email = "Enter a valid email address.";
  if (!/^\+?[0-9][0-9\s-]{6,17}[0-9]$/.test(v("phone"))) e.phone = "Enter a valid phone number.";
  if (String(fd.get("password") ?? "").length < 8) e.password = "Use at least 8 characters.";
  const logo = fd.get("logo") as File | null;
  if (logo && logo.size > 3 * 1024 * 1024) e.logo = "Images must be 3 MB or smaller.";
  return e;
}

export function SignupForm() {
  const [state, action] = useActionState(signup, undefined);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<string | null>(null);
  const err = { ...state?.fieldErrors, ...local };
  const val = state?.values ?? {};

  return (
    <form
      action={action}
      noValidate
      className="space-y-5"
      onSubmit={(ev) => {
        const e = check(new FormData(ev.currentTarget));
        setLocal(e);
        if (Object.keys(e).length) ev.preventDefault();
      }}
    >
      <FormRow label="Organization name" htmlFor="name" error={err.name}>
        <input id="name" name="name" className="field" defaultValue={val.name} aria-invalid={!!err.name} />
      </FormRow>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormRow label="Email" htmlFor="email" error={err.email}>
          <input id="email" name="email" type="email" autoComplete="email" className="field" defaultValue={val.email} aria-invalid={!!err.email} />
        </FormRow>
        <FormRow label="Phone" htmlFor="phone" error={err.phone}>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="field" defaultValue={val.phone} aria-invalid={!!err.phone} />
        </FormRow>
      </div>
      <FormRow label="Password" htmlFor="password" error={err.password} hint="At least 8 characters.">
        <input id="password" name="password" type="password" autoComplete="new-password" className="field" aria-invalid={!!err.password} />
      </FormRow>
      <FormRow label="Logo (optional)" htmlFor="logo" error={err.logo} hint="PNG, JPG or WEBP, up to 3 MB.">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center border border-dashed border-ink/40 bg-sheet">
            {preview ? <img src={preview} alt="" className="h-full w-full object-contain" /> : <span className="label">Logo</span>}
          </div>
          <input
            id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/gif"
            className="text-[13px] file:mr-3 file:border file:border-ink file:bg-transparent file:px-3 file:py-1.5 file:font-mono file:text-[11px] file:uppercase"
            onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : null); }}
          />
        </div>
      </FormRow>
      <FormRow label="About your organization (optional)" htmlFor="description" error={err.description}>
        <textarea id="description" name="description" rows={3} className="field" defaultValue={val.description} />
      </FormRow>
      <Submit pending="Creating…">Create account</Submit>
    </form>
  );
}
