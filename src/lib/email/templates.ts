/**
 * Notification emails (HTML + plain text). Table layout with inline styles so
 * it renders in Outlook, Gmail and Apple Mail. Brand: Deep Navy header band,
 * Modern Blue button.
 *
 * Never put the tax ID, bank details or signatures in an email: they stay in Dropbox.
 */
import { BRAND, FORM_TITLE } from "@/lib/brand";
import { formatTimestamp } from "@/lib/format";
import { PAYMENT_TERMS, REVIEW_TIME } from "@/lib/options";
import type { CreditData } from "@/lib/schema";

export type EmailContent = { subject: string; html: string; text: string };

export type NotificationInput = {
  data: CreditData;
  submissionId: string;
  submittedAt: Date;
  folderLink: string;
  attachmentCount: number;
  /** Absolute URL of the white logo for the header band, if the site URL is known. */
  logoUrl?: string | null;
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** HTML-escape and keep line breaks. */
const escLines = (s: string) => esc(s).replace(/\r?\n/g, "<br>");

// ---------------------------------------------------------------------------

export function notificationEmail(input: NotificationInput): EmailContent {
  const { data, submissionId, submittedAt, folderLink, attachmentCount } = input;
  const submitted = formatTimestamp(submittedAt);
  const subject = `New ${FORM_TITLE}: ${data.company}`;
  const amount = `$${data.creditAmount.replace(/^\$\s?/, "")}`;
  const summary = `${amount} requested, ${data.taxStatus.toLowerCase()}`;
  const files = attachmentCount === 1 ? "1 file" : `${attachmentCount} files`;

  const rows: [string, string, ("text" | "html")?][] = [
    ["Company", data.company],
    ["Contact", data.contactName],
    ["Phone", `<a href="tel:${esc(data.phone.replace(/[^\d+]/g, ""))}" style="color:${BRAND.deepNavy};">${esc(data.phone)}</a>`, "html"],
    ["Email", `<a href="mailto:${esc(data.email)}" style="color:${BRAND.deepNavy};">${esc(data.email)}</a>`, "html"],
    ["Location", `${data.city}, ${data.state}`],
    ["Organization", data.organizationType],
    ["Credit requested", `${amount}, ${PAYMENT_TERMS}`],
    ["Tax status", data.taxStatus === "Non-Taxable" ? `Non-Taxable, tax exempt form attached (${files})` : data.taxStatus],
    ["Personal guaranty", data.addGuaranty ? "Signed" : "Not included"],
  ];

  const rowHtml = rows
    .map(
      ([label, value, kind]) => `
          <tr>
            <td style="padding:9px 12px 9px 0;border-bottom:1px solid ${BRAND.lightBlueGray};color:${BRAND.steelBlue};font-size:14px;width:140px;vertical-align:top;">${esc(label)}</td>
            <td style="padding:9px 0;border-bottom:1px solid ${BRAND.lightBlueGray};color:${BRAND.charcoal};font-size:15px;vertical-align:top;">${kind === "html" ? value : escLines(value)}</td>
          </tr>`,
    )
    .join("");

  const brand = input.logoUrl
    ? `<img src="${esc(input.logoUrl)}" width="54" height="36" alt="AT Sports" style="display:block;border:0;height:36px;width:auto;">`
    : `<span style="font-size:18px;font-weight:800;letter-spacing:3px;color:${BRAND.offWhite};">AT SPORTS</span>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.offWhite};">
  <div style="display:none;max-height:0;overflow:hidden;">${esc(`${data.company}: ${summary}`)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.offWhite};">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${BRAND.white};border:1px solid ${BRAND.lightBlueGray};border-radius:8px;overflow:hidden;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
          <tr>
            <td style="background:${BRAND.deepNavy};padding:18px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">${brand}</td>
                  <td align="right" style="vertical-align:middle;color:${BRAND.offWhite};font-size:15px;font-weight:700;">New ${esc(FORM_TITLE)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 24px 8px;">
              <p style="margin:0 0 4px;color:${BRAND.charcoal};font-size:20px;font-weight:700;line-height:1.3;">${esc(data.company)}</p>
              <p style="margin:0;color:${BRAND.steelBlue};font-size:14px;">${esc(summary)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${rowHtml}
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 24px 8px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="border-radius:6px;background:${BRAND.modernBlue};">
                    <a href="${esc(folderLink)}" style="display:inline-block;padding:14px 28px;color:${BRAND.white};font-size:18px;font-weight:700;text-decoration:none;border-radius:6px;">Open Dropbox folder</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 24px 24px;color:${BRAND.steelBlue};font-size:13px;line-height:1.5;text-align:center;">
              Reference <strong style="color:${BRAND.charcoal};">${esc(submissionId)}</strong> · Submitted ${esc(submitted)}<br>
              The signed application is in the Dropbox folder. It isn’t attached because it contains bank and tax details.<br>Reply to this email to contact ${esc(data.contactName)}.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `New ${FORM_TITLE}`,
    "",
    `${data.company}`,
    summary,
    "",
    ...rows.map(([label, value, kind]) => `${label}: ${kind === "html" ? (label === "Phone" ? data.phone : data.email) : value.replace(/\n/g, ", ")}`),
    "",
    `Dropbox folder: ${folderLink}`,
    "",
    `Reference: ${submissionId}`,
    `Submitted: ${submitted}`,
    "The signed application is in the Dropbox folder. It isn't attached because it contains bank and tax details.",
  ].join("\n");

  return { subject, html, text };
}

/** Optional copy for the customer (SEND_CUSTOMER_COPY=true). */
export function customerCopyEmail(input: Omit<NotificationInput, "folderLink" | "attachmentCount">): EmailContent {
  const { data, submissionId, submittedAt } = input;
  const subject = `Your AT Sports ${FORM_TITLE} (${submissionId})`;
  const brand = input.logoUrl
    ? `<img src="${esc(input.logoUrl)}" width="54" height="36" alt="AT Sports" style="display:block;border:0;height:36px;width:auto;">`
    : `<span style="font-size:18px;font-weight:800;letter-spacing:3px;color:${BRAND.offWhite};">AT SPORTS</span>`;
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.offWhite};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.offWhite};">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${BRAND.white};border:1px solid ${BRAND.lightBlueGray};border-radius:8px;overflow:hidden;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
        <tr><td style="background:${BRAND.deepNavy};padding:18px 24px;">${brand}</td></tr>
        <tr><td style="padding:24px;color:${BRAND.charcoal};font-size:15px;line-height:1.6;">
          <p style="margin:0 0 12px;">Hello ${esc(data.contactName)},</p>
          <p style="margin:0 0 12px;">We received the ${esc(FORM_TITLE)} for <strong>${esc(data.company)}</strong>. ${esc(REVIEW_TIME)}</p>
          <p style="margin:0 0 12px;">Reference number: <strong>${esc(submissionId)}</strong><br>Submitted ${esc(formatTimestamp(submittedAt))}</p>
          <p style="margin:0;color:${BRAND.steelBlue};font-size:13px;">Please keep this reference number for any follow-up with AT Sports.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  const text = [
    `Hello ${data.contactName},`,
    "",
    `We received the ${FORM_TITLE} for ${data.company}. ${REVIEW_TIME}`,
    "",
    `Reference number: ${submissionId}`,
    `Submitted ${formatTimestamp(submittedAt)}`,
  ].join("\n");
  return { subject, html, text };
}
