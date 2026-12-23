import "server-only";
import { randomInt } from "node:crypto";
import { isoDateInNewYork } from "@/lib/format";

// Crockford base32 without I, L, O, U: easy to read aloud over the phone.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Human-friendly reference, e.g. "CR-20260922-7K3Q". */
export function newSubmissionId(now: Date): string {
  const suffix = Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `CR-${isoDateInNewYork(now).replace(/-/g, "")}-${suffix}`;
}

export const shortIdOf = (submissionId: string) => submissionId.slice(-4);
