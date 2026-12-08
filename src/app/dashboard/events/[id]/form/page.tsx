import { db } from "@/lib/db";
import { requireOwnedEvent } from "@/lib/auth";
import { FormBuilder } from "./builder";
import type { FieldDef } from "@/lib/fields";

export const metadata = { title: "Registration form" };

export default async function FormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireOwnedEvent(id);
  const [fields, regs] = await Promise.all([
    db.formField.findMany({ where: { eventId: id }, orderBy: { position: "asc" } }),
    db.registration.count({ where: { eventId: id } }),
  ]);
  return <FormBuilder eventId={id} initial={fields as FieldDef[]} hasRegistrations={regs > 0} />;
}
