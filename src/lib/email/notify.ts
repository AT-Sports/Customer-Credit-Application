import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resend } from "resend";
import { customerCopyEmail, notificationEmail, type EmailContent, type NotificationInput } from "./templates";

/**
 * All email sending goes through this module, so the provider (Resend) can be
 * swapped by changing only `deliver()`.
 */

type Outgoing = EmailContent & {
  to: string[];
  replyTo?: string;
};

export type SendResult = { ok: true; id: string } | { ok: false; error: string };

const DEV_OUTBOX = path.join(process.cwd(), ".local-dropbox", "_outbox");

function recipients(): string[] {
  return (process.env.NOTIFY_EMAIL || "credit@atsports.com")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Absolute URL for the white logo, when the deployed site's address is known. */
export function siteLogoUrl(): string | null {
  const host = process.env.PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!host) return null;
  const base = host.startsWith("http") ? host : `https://${host}`;
  return `${base.replace(/\/$/, "")}/at-sports-logo-white.png`;
}

async function deliver(message: Outgoing): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === "production") return { ok: false, error: "RESEND_API_KEY is not set" };
    // Development without Resend: save the email so it can be opened in a browser.
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    await mkdir(/* turbopackIgnore: true */ DEV_OUTBOX, { recursive: true });
    const file = path.join(/* turbopackIgnore: true */ DEV_OUTBOX, `${stamp}.html`);
    const header = `<!-- To: ${message.to.join(", ")} | Reply-To: ${message.replyTo ?? "-"} | Subject: ${message.subject} -->\n`;
    await writeFile(file, header + message.html);
    console.info(`[email] RESEND_API_KEY not set; saved "${message.subject}" to ${file}`);
    return { ok: true, id: `local:${file}` };
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || "AT Sports Credit Application <forms@atsports.com>",
    to: message.to,
    replyTo: message.replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
  if (error || !data) return { ok: false, error: error?.message ?? "Unknown Resend error" };
  return { ok: true, id: data.id };
}

/** Email the credit team: summary and Dropbox folder button (no attachments). */
export async function sendNotification(
  input: Omit<NotificationInput, "logoUrl">,
): Promise<SendResult> {
  try {
    const content = notificationEmail({ ...input, logoUrl: siteLogoUrl() });
    return await deliver({
      ...content,
      to: recipients(),
      replyTo: input.data.email,
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/** Optional: email the applicant a receipt (SEND_CUSTOMER_COPY=true). */
export async function sendCustomerCopy(
  input: Omit<NotificationInput, "logoUrl" | "folderLink" | "attachmentCount">,
): Promise<SendResult> {
  if (process.env.SEND_CUSTOMER_COPY !== "true") return { ok: true, id: "disabled" };
  try {
    const content = customerCopyEmail({ ...input, logoUrl: siteLogoUrl() });
    return await deliver({
      ...content,
      to: [input.data.email],
      replyTo: recipients()[0],
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
