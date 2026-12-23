import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { signingSecret } from "./env";

/**
 * Small tamper-proof tokens (payload.signature, both base64url). Lets the
 * server hand state to the browser between requests without a database.
 */
export function signToken(purpose: string, payload: object, ttlMs: number): string {
  const body = Buffer.from(JSON.stringify({ ...payload, p: purpose, exp: Date.now() + ttlMs })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyToken<T>(purpose: string, token: unknown): T | null {
  if (typeof token !== "string" || token.length > 4000) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (data.p !== purpose || typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data as T;
  } catch {
    return null;
  }
}

function sign(body: string): string {
  return createHmac("sha256", signingSecret()).update(body).digest("base64url");
}
