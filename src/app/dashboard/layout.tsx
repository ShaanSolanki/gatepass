import Link from "next/link";
import { requireOrg } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Wordmark } from "@/components/ui";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const org = await requireOrg();
  return (
    <div className="min-h-screen">
      <header className="border-b border-ink bg-paper">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 sm:px-8">
          <Wordmark href="/dashboard" small />
          <nav className="flex gap-4 font-mono text-[12px] uppercase tracking-[0.08em]">
            <Link href="/dashboard" className="hover:text-signal">Overview</Link>
            <Link href="/dashboard/events/new" className="hover:text-signal">+ New event</Link>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {org.logoUrl ? <img src={org.logoUrl} alt="" className="h-7 w-7 border border-rule object-contain" /> : null}
            <span className="max-w-[14rem] truncate text-[14px] font-medium">{org.name}</span>
            <form action={logout}><button className="btn-ghost btn-sm">Log out</button></form>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">{children}</div>
    </div>
  );
}
