"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { createSession, destroySession } from "@/lib/session";

// The platform admin is a single account configured by env vars (ADMIN_EMAIL + ADMIN_PASSWORD_HASH),
// not a row in the database, so no organization signup can ever become an admin.
export async function adminLogin(_: { error?: string } | undefined, fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const ok = !!hash && email === (process.env.ADMIN_EMAIL ?? "").toLowerCase() && (await bcrypt.compare(password, hash));
  if (!ok) return { error: "Email or password is wrong." };
  await createSession({ sub: "admin", role: "admin" });
  redirect("/admin");
}

export async function adminLogout() {
  await destroySession();
  redirect("/admin/login");
}

export async function setOrgActive(orgId: string, isActive: boolean) {
  await requireAdmin();
  await db.organization.update({ where: { id: orgId }, data: { isActive } });
  revalidatePath("/admin");
}

export async function setTakenDown(eventId: string, takenDown: boolean) {
  await requireAdmin();
  await db.event.update({ where: { id: eventId }, data: { takenDown } });
  revalidatePath("/admin");
}
