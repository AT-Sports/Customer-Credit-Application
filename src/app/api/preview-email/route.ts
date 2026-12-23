/** DEV ONLY: the credit team email with sample data. Add ?customer=1 for the applicant's receipt. 404 in production. */
import { customerCopyEmail, notificationEmail } from "@/lib/email/templates";
import { sampleProps } from "@/lib/pdf/sample";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });
  const url = new URL(request.url);
  const { data, submissionId, submittedAt, attachments } = sampleProps();
  const common = { data, submissionId, submittedAt, logoUrl: `${url.origin}/at-sports-logo-white.png` };
  const email = url.searchParams.has("customer")
    ? customerCopyEmail(common)
    : notificationEmail({ ...common, folderLink: "https://www.dropbox.com/home", attachmentCount: attachments.length });
  return new Response(email.html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
