"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  ["", "Overview"],
  ["/landing", "Landing page"],
  ["/form", "Registration form"],
  ["/tickets", "Tickets"],
  ["/details", "Details"],
] as const;

export function EventTabs({ id }: { id: string }) {
  const path = usePathname();
  const base = `/dashboard/events/${id}`;
  return (
    <nav className="-mb-px flex gap-0 overflow-x-auto border-b border-rule" aria-label="Event sections">
      {TABS.map(([href, label]) => {
        const active = path === base + href;
        return (
          <Link
            key={href}
            href={base + href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-4 py-3 font-mono text-[12px] uppercase tracking-[0.08em] ${
              active ? "border-signal text-ink" : "border-transparent text-ink-mute hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
