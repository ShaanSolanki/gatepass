import { Wordmark } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative hidden overflow-hidden bg-ink p-10 text-paper lg:flex lg:flex-col">
        <div className="[&_a]:text-paper"><Wordmark /></div>
        <div className="mt-auto">
          <p className="label !text-paper/50">For organizers</p>
          <p className="mt-3 font-display text-[4.5rem] font-extrabold uppercase leading-[0.86] tracking-tight [font-stretch:70%]">
            Make the page.<br />Open the doors.<br /><span className="text-signal">Count heads.</span>
          </p>
          <ul className="mt-10 grid grid-cols-3 border-t border-paper/20 pt-4 font-mono text-[11px] uppercase tracking-[0.08em] text-paper/60">
            <li>01 Event page</li>
            <li>02 Form + tickets</li>
            <li>03 Guest list</li>
          </ul>
        </div>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <div className="lg:hidden"><Wordmark /></div>
        <div className="my-auto w-full max-w-md py-10">{children}</div>
      </main>
    </div>
  );
}
