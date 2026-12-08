import { deleteEvent, setStatus } from "@/app/actions/events";
import { Submit } from "@/components/submit";

// Each button is its own tiny form bound to a server action, so it works without client JS.
export function EventActions({ id, status, slug, deleteError, total }: { id: string; status: string; slug: string; deleteError: boolean; total: number }) {
  const btn = (to: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED", label: string, cls = "btn-ghost") => (
    <form action={setStatus.bind(null, id, to)}>
      <Submit className={`${cls} w-full`} pending="…">{label}</Submit>
    </form>
  );
  return (
    <div className="space-y-8">
      <div>
        <h2 className="label border-b border-ink pb-2">Status</h2>
        <div className="grid gap-2 pt-3">
          {status === "DRAFT" ? btn("PUBLISHED", "Publish event", "btn-primary") : null}
          {status === "PUBLISHED" ? (
            <>
              {btn("CLOSED", "Close registrations")}
              {btn("DRAFT", "Unpublish (back to draft)")}
            </>
          ) : null}
          {status === "CLOSED" ? btn("PUBLISHED", "Reopen registrations", "btn-primary") : null}
          {status !== "CANCELLED" ? btn("CANCELLED", "Cancel event", "btn-danger") : btn("DRAFT", "Restore as draft")}
        </div>
      </div>

      <details id="danger" open={deleteError} className="border border-signal/60 p-4">
        <summary className="cursor-pointer font-mono text-[12px] uppercase tracking-[0.08em] text-signal">Delete event</summary>
        <form action={deleteEvent.bind(null, id)} className="mt-3 space-y-3">
          <p className="text-[13px] text-ink-soft">
            Removes the event, its page, form, tickets{total ? <> and <b>{total} registrations</b></> : null}. This cannot be undone. Type{" "}
            <code className="bg-sheet px-1 font-mono">{slug}</code> to confirm.
          </p>
          <input name="confirm" className="field font-mono text-[13px]" aria-invalid={deleteError} autoComplete="off" />
          {deleteError ? <p className="text-[13px] text-signal">That did not match. Nothing was deleted.</p> : null}
          <Submit className="btn-danger w-full" pending="Deleting…">Delete for good</Submit>
        </form>
      </details>
    </div>
  );
}
