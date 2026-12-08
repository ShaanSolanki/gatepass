"use client";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { FormRow, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error ? <Notice tone="error">{state.error}</Notice> : null}
      <input type="hidden" name="next" value={next} />
      <FormRow label="Email" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="email" required className="field" defaultValue={state?.values?.email} />
      </FormRow>
      <FormRow label="Password" htmlFor="password">
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </FormRow>
      <Submit pending="Checking…">Log in</Submit>
    </form>
  );
}
