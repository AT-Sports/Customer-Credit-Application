/**
 * Attachment rules shared by the browser (file picker) and the server (/api/submissions/init).
 */

export const MAX_FILES = 10;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

/**
 * Start of every uploaded file's name. A company folder can hold several applications,
 * so the reference number ties each tax form to its own.
 */
export const taxFilePrefix = (submissionId: string) => `Tax Exempt Form - ${submissionId} - `;

export type AttachmentKind = "image" | "document";

/** Allowed extensions → kind. Extensions are checked because phones often send HEIC with no MIME type. */
const EXTENSIONS: Record<string, AttachmentKind> = {
  jpg: "image", jpeg: "image", png: "image", webp: "image", heic: "image", heif: "image",
  pdf: "document", doc: "document", docx: "document",
};

/** `accept` attribute for the file input. */
export const ACCEPT = ".pdf,.doc,.docx,image/jpeg,image/png,image/webp,.heic,.heif";

export const ALLOWED_DESCRIPTION = "PDF, Word files and photos";

export function extensionOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i + 1).toLowerCase();
}

/** Classify a file by its extension. Returns null if not allowed. */
export function attachmentKind(name: string): AttachmentKind | null {
  return EXTENSIONS[extensionOf(name)] ?? null;
}

export type AttachmentProblem = "type" | "size" | "empty";

export function checkAttachment(name: string, size: number): AttachmentProblem | null {
  if (!attachmentKind(name)) return "type";
  if (size === 0) return "empty";
  if (size > MAX_FILE_BYTES) return "size";
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
}
