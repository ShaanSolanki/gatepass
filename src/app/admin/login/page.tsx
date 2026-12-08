"use client";
import { useActionState } from "react";
import { adminLogin } from "@/app/actions/admin";
import { FormRow, Notice, Wordmark } from "@/components/ui";
import { Submit } from "@/components/submit";

export default function AdminLogin() {
  const [state, action] = useActionState(adminLogin, undefined);
  return (
    <main className="mx-auto max-w-sm px-5 py-16">
      <Wordmark />
      <p className="label mt-10">Platform admin</p>
      <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-tight [font-stretch:80%]">Admin log in</h1>
      <form action={action} className="mt-8 space-y-5">
        {state?.error ? <Notice tone="error">{state.error}</Notice> : null}
        <FormRow label="Email" htmlFor="email"><input id="email" name="email" type="email" className="field" required /></FormRow>
        <FormRow label="Password" htmlFor="password"><input id="password" name="password" type="password" className="field" required /></FormRow>
        <Submit pending="Checking…">Log in</Submit>
      </form>
    </main>
  );
}
