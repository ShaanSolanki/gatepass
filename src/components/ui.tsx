import Link from "next/link";
import type { ReactNode } from "react";

export function Wordmark({ href = "/", small = false }: { href?: string; small?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2" aria-label="Gatepass home">
      <span className={`inline-block border border-ink bg-ink ${small ? "h-4 w-2.5" : "h-5 w-3"} group-hover:bg-signal group-hover:border-signal`} />
      <span className={`font-display font-extrabold uppercase tracking-tight [font-stretch:75%] ${small ? "text-lg" : "text-xl"}`}>Gatepass</span>
    </Link>
  );
}

export function FormRow({ label, htmlFor, error, hint, children }: { label: string; htmlFor?: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="label block">{label}</label>
      {children}
      {error ? <p className="text-[13px] text-signal" role="alert">{error}</p> : hint ? <p className="text-[13px] text-ink-mute">{hint}</p> : null}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "border-hold text-hold",
  PUBLISHED: "border-go text-go",
  CLOSED: "border-ink-mute text-ink-mute",
  CANCELLED: "border-signal text-signal line-through",
};

export function StatusTag({ status }: { status: string }) {
  const text = status === "PUBLISHED" ? "Live" : status.toLowerCase();
  return <span className={`inline-block border px-1.5 font-mono text-[10px] uppercase tracking-[0.1em] ${STATUS_STYLE[status] ?? ""}`}>{text}</span>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-ink/30 px-6 py-10">
      <p className="font-display text-2xl font-bold [font-stretch:85%]">{title}</p>
      {children ? <div className="mt-2 max-w-md text-ink-mute">{children}</div> : null}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "ok"; children: ReactNode }) {
  const c = tone === "error" ? "border-signal text-signal" : tone === "ok" ? "border-go text-go" : "border-ink/40 text-ink-soft";
  return <div className={`border-l-4 bg-sheet px-4 py-3 text-[14px] ${c}`} role={tone === "error" ? "alert" : "status"}>{children}</div>;
}
