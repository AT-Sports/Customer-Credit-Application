/**
 * Step 1 of a submission: validate the attachment list, create the Dropbox
 * folders, and return one temporary upload link per file. The browser then
 * uploads straight to Dropbox, so files never pass through Vercel.
 */
import { checkAttachment, formatBytes, MAX_FILE_BYTES, TAX_FILE_PREFIX } from "@/lib/attachments";
import { FORM_TITLE } from "@/lib/brand";
import { isoDateInNewYork } from "@/lib/format";
import { sanitizeName } from "@/lib/names";
import { errorResponse, json } from "@/lib/server/http";
import { newSubmissionId, shortIdOf } from "@/lib/server/ids";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import type { SubmissionToken } from "@/lib/server/submission-token";
import { signToken, verifyToken } from "@/lib/server/token";
import { turnstileEnabled, verifyTurnstile } from "@/lib/server/turnstile";
import { assertInsideRoot, getStorage, joinPath, submissionFolderName, uniqueFileNames } from "@/lib/storage";
import { initRequestSchema, type InitResponse } from "@/lib/submission-api";

export const runtime = "nodejs";

const TOKEN_TTL_MS = 6 * 60 * 60 * 1000;

export async function POST(request: Request) {
  const parsed = initRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Invalid request.", 400);
  const { company, files, website } = parsed.data;
  if (website) return errorResponse("Invalid request.", 400); // honeypot

  for (const f of files) {
    const problem = checkAttachment(f.name, f.size);
    if (problem === "type") return errorResponse(`“${f.name}” isn’t a supported file type.`, 400);
    if (problem === "size") return errorResponse(`“${f.name}” is larger than ${formatBytes(MAX_FILE_BYTES)}.`, 400);
    if (problem === "empty") return errorResponse(`“${f.name}” is empty.`, 400);
  }

  // Continue an existing submission (retry / added files) when the token is valid and still matches.
  const existing = verifyToken<SubmissionToken>("submission", parsed.data.token);
  const reuse = existing && existing.company === company ? existing : null;

  if (!reuse) {
    const ip = clientIp(request);
    const limit = rateLimit(`init:${ip}`, 5, 10 * 60 * 1000);
    if (!limit.ok) {
      return errorResponse("Too many submissions from this network. Please wait a few minutes and try again.", 429, {
        "Retry-After": String(limit.retryAfterSec),
      });
    }
    if (turnstileEnabled() && !(await verifyTurnstile(parsed.data.turnstileToken, ip))) {
      return errorResponse("Please complete the verification check above the Submit button and try again.", 403);
    }
  }

  try {
    const storage = getStorage();
    let submissionId: string;
    let folder: string;

    if (reuse) {
      submissionId = reuse.sid;
      folder = reuse.folder;
    } else {
      const now = new Date();
      submissionId = newSubmissionId(now);
      const root = await storage.ensureFolder(storage.root);
      const companyFolder = await storage.ensureFolder(joinPath(root, sanitizeName(company)));
      folder = await storage.ensureFolder(
        joinPath(companyFolder, submissionFolderName(isoDateInNewYork(now), FORM_TITLE, shortIdOf(submissionId))),
      );
    }
    assertInsideRoot(folder, storage.root);

    const taken = reuse ? (await storage.listFiles(folder)).map((f) => f.name) : [];
    const names = uniqueFileNames(files.map((f) => `${TAX_FILE_PREFIX}${f.name}`), taken);

    const uploads = await mapLimit(files, 5, async (f, i) => {
      const target = joinPath(folder, names[i]);
      assertInsideRoot(target, storage.root);
      return { id: f.id, name: names[i], url: await storage.createUploadLink(target) };
    });

    const token = signToken(
      "submission",
      { sid: submissionId, folder, company } satisfies SubmissionToken,
      TOKEN_TTL_MS,
    );
    return json<InitResponse>({ submissionId, token, uploads });
  } catch (error) {
    console.error("[submissions/init]", error);
    return errorResponse("We couldn’t prepare your upload. Please try again in a moment.", 502);
  }
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}
