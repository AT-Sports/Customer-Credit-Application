import "server-only";

/** Development only. In production DROPBOX_ROOT_PATH must be set, so applications can't land in the wrong folder. */
const DEV_ROOT = "/Credit Applications";

/** "/Finance//Credit Applications/" → "/Finance/Credit Applications" */
export function normalizeDropboxPath(p: string): string {
  return "/" + p.split("/").map((s) => s.trim()).filter(Boolean).join("/");
}

/** Forgives common paste slips: spaces, line breaks, quotes, or a leading "NAME=". */
function secret(name: string): string {
  return (process.env[name] ?? "").replace(/\s+/g, "").replace(new RegExp(`^${name}=`), "").replace(/^["']|["']$/g, "");
}

export const env = {
  isProduction: process.env.NODE_ENV === "production",
  dropboxAppKey: secret("DROPBOX_APP_KEY"),
  dropboxAppSecret: secret("DROPBOX_APP_SECRET"),
  dropboxRefreshToken: secret("DROPBOX_REFRESH_TOKEN"),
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

/** Describes the saved refresh token for the logs without revealing any of it. */
export function refreshTokenHint(): string {
  const t = env.dropboxRefreshToken;
  if (t.startsWith("sl.")) return "it looks like a short-lived access token, not a refresh token";
  if (t === env.dropboxAppKey) return "it is the app key";
  if (t === env.dropboxAppSecret) return "it is the app secret";
  return `it is ${t.length} characters long (refresh tokens are usually 64; the one-time approval code is about 43)`;
}
