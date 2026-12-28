/**
 * Step 2 of a submission (after the browser has uploaded the files):
 * re-validate the form, render the PDF, save it next to the attachments,
 * make a folder link, and return the PDF so the customer can keep a copy.
 */
import { after } from "next/server";
import { attachmentKind, taxFilePrefix } from "@/lib/attachments";
import { sendCustomerCopy, sendNotification } from "@/lib/email/notify";
import { creditApplicationFileName, isApplicationPdf, renderCreditApplicationPdf } from "@/lib/pdf/render";
import { creditSchema } from "@/lib/schema";
import { errorResponse, json } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { verifyToken } from "@/lib/server/token";
import { assertInsideRoot, getStorage, joinPath } from "@/lib/storage";
import { completeRequestSchema, type CompleteResponse } from "@/lib/submission-api";
import type { SubmissionToken } from "@/lib/server/submission-token";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const limit = rateLimit(`complete:${clientIp(request)}`, 10, 10 * 60 * 1000);
  if (!limit.ok) {
    return errorResponse("Too many attempts. Please wait a few minutes and try again.", 429, {
      "Retry-After": String(limit.retryAfterSec),
    });
  }

  const body = completeRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return errorResponse("Invalid request.", 400);

  const session = verifyToken<SubmissionToken>("submission", body.data.token);
  if (!session) return errorResponse("This submission has expired. Please press Try again.", 410);

  // Same schema as the browser: never trust the client.
  const parsed = creditSchema.safeParse(body.data.data);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return errorResponse(`Please check the form: ${first?.message ?? "some answers are invalid"}.`, 422);
  }
  const data = parsed.data;
  if (data.website) return errorResponse("Invalid request.", 400);

  try {
    const storage = getStorage();
    assertInsideRoot(session.folder, storage.root);

    // The folder may hold this company's earlier applications: only look at files with this reference number.
    const stored = await storage.listFiles(session.folder);
    const alreadyDone = stored.some((f) => isApplicationPdf(f.name, session.sid));
    const attachments = stored
      .filter((f) => data.taxStatus === "Tax Exempt" && f.name.startsWith(taxFilePrefix(session.sid)))
      .map((f) => ({ name: f.name, kind: attachmentKind(f.name) ?? ("document" as const) }));

    // The browser says a form was attached; check that it really arrived.
    if (data.taxStatus === "Tax Exempt" && attachments.length === 0) {
      return errorResponse("We didn’t receive your state tax exempt forms. Please attach them again and resubmit.", 422);
    }

    const submittedAt = new Date();
    const pdfProps = { data, submissionId: session.sid, submittedAt, attachments, ip: clientIp(request) };
    // The applicant's copy hides most of the tax ID and account number: it may sit in a shared Downloads folder.
    const customerPdf = await renderCreditApplicationPdf({ ...pdfProps, masked: true });
    const pdfFileName = creditApplicationFileName(data.company, session.sid);

    if (!alreadyDone) {
      // A repeated request (double click, retry) doesn't save a second PDF.
      const pdf = await renderCreditApplicationPdf(pdfProps);
      await storage.upload(joinPath(session.folder, pdfFileName), pdf);
      const folderLink = await storage.folderLink(session.folder);
      console.info(`[submissions/complete] ${session.sid} saved to ${session.folder}`);

      // Email after responding: the files are already safe in Dropbox, so an email
      // problem must never turn the customer's submission into an error.
      after(async () => {
        const common = { data, submissionId: session.sid, submittedAt };
        const sent = await sendNotification({ ...common, folderLink, attachmentCount: attachments.length });
        if (sent.ok) console.info(`[email] notification for ${session.sid} sent (${sent.id})`);
        else console.error(`[email] notification for ${session.sid} FAILED: ${sent.error}`);
        const copy = await sendCustomerCopy(common);
        if (!copy.ok) console.error(`[email] customer copy for ${session.sid} FAILED: ${copy.error}`);
      });
    }

    return json<CompleteResponse>({
      submissionId: session.sid,
      pdfFileName,
      pdfBase64: customerPdf.toString("base64"),
      attachmentCount: attachments.length,
    });
  } catch (error) {
    console.error("[submissions/complete]", error);
    return errorResponse("We couldn’t finish saving your application. Please press Try again.", 502);
  }
}
