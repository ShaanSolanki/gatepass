import Link from "next/link";
import { SignupForm } from "./form";

export const metadata = { title: "Register your organization" };

export default function SignupPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight [font-stretch:80%]">Register your organization</h1>
      <p className="mt-2 text-ink-mute">
        Already registered? <Link href="/login" className="text-ink underline decoration-signal decoration-2 underline-offset-4">Log in</Link>
      </p>
      <div className="mt-8"><SignupForm /></div>
    </>
  );
}
