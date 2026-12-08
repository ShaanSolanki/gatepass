"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";
import { saveImage, UploadError } from "@/lib/upload";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> } | undefined;

const SignupSchema = z.object({
  name: z.string().trim().min(2, "Enter your organization's name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  phone: z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,17}[0-9]$/, "Enter a valid phone number."),
  password: z.string().min(8, "Use at least 8 characters.").max(100),
  description: z.string().trim().max(600, "Keep it under 600 characters.").default(""),
});

function flatten(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const raw = Object.fromEntries(["name", "email", "phone", "password", "description"].map((k) => [k, String(fd.get(k) ?? "")]));
  const values = { ...raw, password: "" };
  const parsed = SignupSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: flatten(parsed.error), values };

  const exists = await db.organization.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
  if (exists) return { fieldErrors: { email: "An organization with this email already exists. Log in instead." }, values };

  let logoUrl: string | null = null;
  try {
    logoUrl = await saveImage(fd.get("logo") as File | null);
  } catch (e) {
    if (e instanceof UploadError) return { fieldErrors: { logo: e.message }, values };
    throw e;
  }

  const { password, ...profile } = parsed.data;
  const org = await db.organization.create({
    data: { ...profile, passwordHash: await bcrypt.hash(password, 10), logoUrl },
  });
  await createSession({ sub: org.id, role: "org" });
  redirect("/dashboard");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = String(fd.get("next") ?? "");
  const org = email ? await db.organization.findUnique({ where: { email } }) : null;
  // Same message for unknown email and wrong password, so the form does not reveal which emails exist.
  if (!org || !(await bcrypt.compare(password, org.passwordHash))) return { error: "Email or password is wrong.", values: { email } };
  if (!org.isActive) return { error: "This organization has been deactivated by the platform admin.", values: { email } };
  await createSession({ sub: org.id, role: "org" });
  redirect(next.startsWith("/dashboard") ? next : "/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
