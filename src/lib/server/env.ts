import "server-only";

/** Development only. In production DROPBOX_ROOT_PATH must be set, so applications can't land in the wrong folder. */
const DEV_ROOT = "/Credit Applications";

/** "/Finance//Credit Applications/" → "/Finance/Credit Applications" */
export function normalizeDropboxPath(p: string): string {
  return "/" + p.split("/").map((s) => s.trim()).filter(Boolean).join("/");
}

export const env = {
  isProduction: process.env.NODE_ENV === "production",
  dropboxAppKey: process.env.DROPBOX_APP_KEY ?? "",
  dropboxAppSecret: process.env.DROPBOX_APP_SECRET ?? "",
  dropboxRefreshToken: process.env.DROPBOX_REFRESH_TOKEN ?? "",
  dropboxRootPath: normalizeDropboxPath(process.env.DROPBOX_ROOT_PATH || DEV_ROOT),
};

export function dropboxConfigured(): boolean {
  return Boolean(env.dropboxAppKey && env.dropboxAppSecret && env.dropboxRefreshToken && process.env.DROPBOX_ROOT_PATH);
}

/** Secret for signing submission tokens. SUBMISSION_SECRET if set, else the Dropbox app secret. */
export function signingSecret(): string {
  const secret = process.env.SUBMISSION_SECRET || env.dropboxAppSecret;
  if (secret) return secret;
  if (!env.isProduction) return "local-development-only-secret";
  throw new Error("SUBMISSION_SECRET or DROPBOX_APP_SECRET must be set");
}
