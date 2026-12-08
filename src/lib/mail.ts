import nodemailer from "nodemailer";

// Without SMTP settings the email is printed to the server log, so the app runs with zero setup.
export async function sendMail(to: string, subject: string, text: string, html?: string) {
  if (!process.env.SMTP_HOST) {
    console.log(`\n[mail] to=${to}\n[mail] subject=${subject}\n${text}\n`);
    return { logged: true };
  }
  const t = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await t.sendMail({ from: process.env.MAIL_FROM || "Gatepass <no-reply@gatepass.local>", to, subject, text, html });
  return { logged: false };
}
