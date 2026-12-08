import Link from "next/link";
import { LoginForm } from "./form";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight [font-stretch:80%]">Log in</h1>
      <p className="mt-2 text-ink-mute">
        New here? <Link href="/signup" className="text-ink underline decoration-signal decoration-2 underline-offset-4">Register your organization</Link>
      </p>
      <div className="mt-8"><LoginForm next={next ?? ""} /></div>
    </>
  );
}
