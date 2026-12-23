/** Request/response shapes for /api/submissions/*, shared by browser and server. */
import { z } from "zod";
import { MAX_FILE_BYTES, MAX_FILES } from "./attachments";

export const initRequestSchema = z.object({
  company: z.string().trim().min(1).max(100),
  files: z
    .array(
      z.object({
        /** Client-side id, echoed back so the browser can match links to files. */
        id: z.string().min(1).max(40),
        name: z.string().min(1).max(255),
        size: z.number().int().min(1).max(MAX_FILE_BYTES),
        type: z.string().max(200),
      }),
    )
    .max(MAX_FILES),
  /** Present when adding files to (or retrying) a submission already started. */
  token: z.string().max(4000).optional(),
  website: z.string().max(0).optional(),
  /** Cloudflare Turnstile token (only when TURNSTILE_ENABLED=true). */
  turnstileToken: z.string().max(2048).optional(),
});
export type InitRequest = z.infer<typeof initRequestSchema>;

export type InitResponse = {
  submissionId: string;
  token: string;
  uploads: { id: string; name: string; url: string }[];
};

export const completeRequestSchema = z.object({
  token: z.string().min(1).max(4000),
  data: z.unknown(),
});

export type CompleteResponse = {
  submissionId: string;
  pdfFileName: string;
  pdfBase64: string;
  attachmentCount: number;
};

export type ApiError = { error: string };
